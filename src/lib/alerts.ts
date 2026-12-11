import "server-only";
import { defer } from "@/lib/defer";
import { sendOperatorAlertEmail } from "@/lib/email";
import { enforceRateLimit } from "@/lib/rate-limit-shared";

/**
 * Alerte e-mail à l'exploitant (ALERT_EMAIL) quand une confirmation de
 * paiement ou sa revérification échoue. Au plus UNE par type et par heure
 * (par instance sans Upstash) : le webhook est public, il ne doit pas pouvoir
 * remplir la boîte ni épuiser le quota d'e-mails. N'interrompt et ne retarde
 * jamais le traitement du paiement.
 */
const ALERTS = {
  "webhook-config": "Le secret du webhook CamerPay manque : aucune confirmation n’est acceptée.",
  "webhook-format": "Une confirmation reçue est illisible (format inattendu).",
  "webhook-signature": "Une confirmation a été refusée : signature invalide.",
  "webhook-facture-inconnue": "Une confirmation signée vise une facture inconnue.",
  "webhook-uuid": "Une confirmation porte un identifiant de transaction incohérent.",
  "statut-indisponible": "CamerPay n’a pas pu être interrogé pour vérifier une confirmation.",
  "verification-refusee": "La relecture chez CamerPay ne confirme pas une confirmation reçue.",
  "activation-echec": "Un paiement vérifié n’a pas pu être activé.",
  "preuve-manuelle": "Un paiement Orange Money attend votre vérification (Administration → Commandes).",
  reconciliation: "La revérification des paiements en attente a rencontré des échecs.",
} as const;

export type AlertKind = keyof typeof ALERTS;

const WINDOW_MS = 3_600_000;
const SEND_TIMEOUT_MS = 8_000;

async function deliver(kind: AlertKind, detail?: string): Promise<void> {
  const to = process.env.ALERT_EMAIL?.trim();
  if (!to || !process.env.RESEND_API_KEY) {
    console.warn("[alerte] non envoyée (ALERT_EMAIL ou RESEND_API_KEY absente) :", kind);
    return;
  }
  if (!(await enforceRateLimit(`alerte:${kind}`, 1, WINDOW_MS)).allowed) return;

  // Le détail peut venir de l'extérieur : réduit à des caractères sûrs.
  const safeDetail = detail?.replace(/[^\w .:=,-]/g, "").slice(0, 200);
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    await Promise.race([
      sendOperatorAlertEmail(to, `[Alerte paiement] ${kind}`, [
        ALERTS[kind],
        ...(safeDetail ? [`Détail : ${safeDetail}`] : []),
        `Heure (UTC) : ${new Date().toISOString()}`,
        "Vérifiez Administration → Paiements et les journaux. Procédures : docs/EXPLOITATION.md.",
        "Au plus une alerte de ce type par heure : d’autres cas peuvent exister.",
      ]),
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error("délai d’envoi dépassé")), SEND_TIMEOUT_MS);
      }),
    ]);
  } finally {
    clearTimeout(timer);
  }
}

/** Envoi après la réponse ; les erreurs sont journalisées, jamais propagées. */
export function alertPaymentProblem(kind: AlertKind, detail?: string): Promise<void> {
  return defer(() => deliver(kind, detail));
}
