import { NextResponse } from "next/server";
import { alertPaymentProblem } from "@/lib/alerts";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { creditsForPlan } from "@/config/credits";
import { reconcileCamerPayPayment } from "@/lib/payments/camerpay-settlement";
import { paymentViewState } from "@/lib/payments/payment-state";

/**
 * État d'un paiement, pour la page de suivi. Réservé à son propriétaire : une
 * référence inconnue et celle d'un autre compte donnent la même réponse 404.
 *
 * Si le webhook tarde, la route demande une réconciliation SERVEUR : c'est
 * CamerPay qui est interrogé, par le même chemin d'activation que le webhook.
 * Le navigateur ne fournit qu'une référence et n'influence aucune décision.
 */

/** Laisse au webhook le temps d'arriver avant d'interroger CamerPay. */
const RECONCILE_AFTER_MS = 15_000;
/** Au plus une relecture par facture dans cet intervalle (par instance). */
const RECONCILE_EVERY_MS = 10_000;
const lastCheck = new Map<string, number>();

function dueForCheck(ref: string, now: number): boolean {
  const previous = lastCheck.get(ref);
  if (previous !== undefined && now - previous < RECONCILE_EVERY_MS) return false;
  if (lastCheck.size >= 1_000) lastCheck.clear();
  lastCheck.set(ref, now);
  return true;
}

export async function GET(request: Request) {
  const userId = (await auth())?.user?.id;
  if (!userId) {
    return NextResponse.json({ error: "Non connecté." }, { status: 401 });
  }
  const ref = new URL(request.url).searchParams.get("ref") ?? "";
  const find = () =>
    db.payment.findFirst({
      where: { providerRef: ref, userId },
      select: {
        provider: true,
        providerTxId: true,
        status: true,
        plan: true,
        amount: true,
        currency: true,
        createdAt: true,
      },
    });

  let payment = ref ? await find() : null;
  if (!payment) {
    return NextResponse.json({ error: "Paiement introuvable." }, { status: 404 });
  }

  const now = Date.now();
  if (
    payment.status === "PENDING" &&
    payment.provider === "CAMERPAY" &&
    payment.providerTxId &&
    now - payment.createdAt.getTime() >= RECONCILE_AFTER_MS &&
    dueForCheck(ref, now)
  ) {
    try {
      if ((await reconcileCamerPayPayment(ref)) === "unavailable") {
        await alertPaymentProblem("reconciliation", ref);
      }
    } catch (cause) {
      console.error("[payments/status] réconciliation", cause);
      await alertPaymentProblem("reconciliation", ref);
    }
    payment = (await find()) ?? payment;
  }

  const state = paymentViewState(payment);
  return NextResponse.json(
    {
      state,
      plan: payment.plan,
      amount: payment.amount,
      currency: payment.currency,
      credits: state === "success" ? creditsForPlan(payment.plan) : 0,
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
