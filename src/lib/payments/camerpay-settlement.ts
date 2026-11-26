import "server-only";
import { db } from "@/lib/db";
import { activatePlanByRef } from "@/lib/billing";
import {
  getCamerPayTransaction,
  isCamerPayPaid,
  type CamerPayStatus,
  type CamerPayTransaction,
} from "@/lib/payments/camerpay";

/**
 * Règlement d'un paiement CamerPay — CHEMIN UNIQUE, partagé par le webhook et
 * la réconciliation serveur. Rien n'est activé sans une relecture de la
 * transaction chez CamerPay recoupée avec NOTRE base (uuid, facture, devise,
 * montant). L'activation reste déléguée à activatePlanByRef (idempotente).
 */

export interface SettlablePayment {
  providerRef: string;
  providerTxId: string | null;
  amount: number;
  currency: string;
  status: string;
}

/**
 * La transaction relue concerne-t-elle bien cette facture ?
 *
 * La liaison ne repose PAS sur un champ unique, car /status n'expose pas
 * toujours l'identifiant de facture (absent de la forme plate) : uuid mémorisé
 * à l'initiation (ou couvert par la signature HMAC du webhook), /status
 * interrogé par cet uuid, et merchant_invoice_id comparé quand il est présent.
 */
export function camerPayLinks(
  payment: SettlablePayment,
  uuid: string,
  transaction: CamerPayTransaction,
): { uuidLink: boolean; invoiceLink: boolean } {
  return {
    uuidLink:
      transaction.uuid === uuid &&
      (payment.providerTxId === null || payment.providerTxId === transaction.uuid),
    invoiceLink:
      transaction.invoiceId === null || transaction.invoiceId === payment.providerRef,
  };
}

/**
 * Tous les contrôles exigés pour activer. Le montant et la devise attendus
 * viennent de NOTRE base. Un montant supérieur est toléré (le client a payé
 * plus que dû) ; un montant inférieur est un refus net.
 */
export function camerPayPaidChecks(
  payment: SettlablePayment,
  uuid: string,
  transaction: CamerPayTransaction,
) {
  const links = camerPayLinks(payment, uuid, transaction);
  const paid = isCamerPayPaid(transaction.status);
  const currencyOk = transaction.currency === payment.currency;
  const amountOk = transaction.amount !== null && transaction.amount >= payment.amount;
  return {
    ...links,
    paid,
    currencyOk,
    amountOk,
    coherent: links.uuidLink && links.invoiceLink && paid && currencyOk && amountOk,
  };
}

/** Statuts après lesquels CamerPay n'encaissera pas cette tentative. */
export function isCamerPayDead(status: CamerPayStatus | null): boolean {
  return status === "failed" || status === "cancelled";
}

/**
 * Active un paiement DONT LES CONTRÔLES SONT DÉJÀ PASSÉS.
 *
 * Un paiement marqué FAILED puis confirmé « completed » par CamerPay (nouvel
 * essai sur la même facture) est rouvert : sinon le client aurait payé sans
 * obtenir l'accès. La réouverture est un UPDATE conditionnel ; l'octroi reste
 * unique grâce à la réservation atomique d'activatePlanByRef.
 */
export async function activateVerifiedCamerPayPayment(
  payment: SettlablePayment,
  uuid: string,
): Promise<void> {
  // Mémorise le transaction_uuid s'il manquait, sans jamais écraser une
  // valeur existante : l'UPDATE est conditionné à providerTxId NULL.
  if (!payment.providerTxId) {
    await db.payment
      .updateMany({
        where: { providerRef: payment.providerRef, providerTxId: null },
        data: { providerTxId: uuid },
      })
      .catch((cause: unknown) => {
        console.error("[camerpay] providerTxId non enregistré", cause);
      });
  }
  if (payment.status === "FAILED") {
    console.warn("[camerpay] paiement FAILED confirmé payé, réouverture", payment.providerRef);
    await db.payment.updateMany({
      where: { providerRef: payment.providerRef, provider: "CAMERPAY", status: "FAILED" },
      data: { status: "PENDING" },
    });
  }
  await activatePlanByRef(payment.providerRef);
}

/** PENDING → FAILED uniquement : un paiement SUCCESS ne redescend jamais. */
export async function markCamerPayPaymentFailed(providerRef: string): Promise<boolean> {
  const result = await db.payment.updateMany({
    where: { providerRef, provider: "CAMERPAY", status: "PENDING" },
    data: { status: "FAILED" },
  });
  return result.count === 1;
}

export type ReconcileOutcome = "activated" | "failed" | "pending" | "unavailable" | "ignored";

/**
 * Relit chez CamerPay un paiement resté PENDING et applique le résultat.
 * Exige l'uuid mémorisé à l'initiation : sans lui, rien ne relie de façon
 * sûre une transaction à la facture.
 */
export async function reconcileCamerPayPayment(providerRef: string): Promise<ReconcileOutcome> {
  const payment = await db.payment.findUnique({
    where: { providerRef },
    select: {
      provider: true,
      providerRef: true,
      providerTxId: true,
      amount: true,
      currency: true,
      status: true,
    },
  });
  if (!payment || payment.provider !== "CAMERPAY" || payment.status !== "PENDING") {
    return "ignored";
  }
  const uuid = payment.providerTxId;
  if (!uuid) return "ignored";

  const transaction = await getCamerPayTransaction(uuid);
  if (!transaction) return "unavailable";

  if (camerPayPaidChecks(payment, uuid, transaction).coherent) {
    await activateVerifiedCamerPayPayment(payment, uuid);
    return "activated";
  }
  const links = camerPayLinks(payment, uuid, transaction);
  if (links.uuidLink && links.invoiceLink && isCamerPayDead(transaction.status)) {
    return (await markCamerPayPaymentFailed(providerRef)) ? "failed" : "ignored";
  }
  return "pending";
}
