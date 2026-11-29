import "server-only";
import { DEFAULT_LOCALE, type Locale } from "@/i18n/config";
import { email as messages } from "@/i18n/messages/email";

/**
 * Envoi d'e-mails transactionnels via Resend.
 * Non configuré (RESEND_API_KEY absent) : rien n'est envoyé. Hors
 * production, le lien est journalisé pour que le flux reste testable.
 * Variables d'environnement :
 *  - RESEND_API_KEY : clé API Resend.
 *  - EMAIL_FROM     : expéditeur vérifié (ex. "TELC Simulator <no-reply@ton-domaine>").
 *                     À défaut, le domaine de test Resend (onboarding@resend.dev).
 */

const FROM =
  process.env.EMAIL_FROM ?? "TELC Simulator Pro <onboarding@resend.dev>";

async function send(options: {
  to: string;
  subject: string;
  html: string;
  text: string;
}): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    // Le corps contient le lien de confirmation, donc le JETON en clair.
    // On ne l'écrit QU'EN DÉVELOPPEMENT, où il remplace la boîte mail ; en
    // production un jeton journalisé serait un jeton divulgué (les logs
    // Vercel sont lisibles par tout membre de l'équipe).
    if (process.env.NODE_ENV === "production") {
      console.warn(
        "[email] non envoyé : RESEND_API_KEY manquante (contenu non journalisé)",
      );
      return;
    }
    console.log(
      `[email] (non envoyé — RESEND_API_KEY manquante) → ${options.to} : ${options.subject}\n${options.text}`,
    );
    return;
  }
  const { Resend } = await import("resend");
  const resend = new Resend(apiKey);
  const { error } = await resend.emails.send({ from: FROM, ...options });
  if (error) throw new Error(error.message);
}

const wrap = (
  title: string,
  body: string,
  cta: { href: string; label: string },
  fallback: string,
) => `
  <div style="font-family:system-ui,-apple-system,Segoe UI,sans-serif;max-width:520px;margin:0 auto;color:#111">
    <h2 style="font-size:18px">${title}</h2>
    <p style="font-size:14px;line-height:1.5;color:#333">${body}</p>
    <p style="margin:24px 0">
      <a href="${cta.href}" style="background:#111;color:#fff;text-decoration:none;padding:10px 18px;border-radius:6px;font-size:14px;display:inline-block">${cta.label}</a>
    </p>
    <p style="font-size:12px;color:#777">${fallback}<br>${cta.href}</p>
  </div>`;

/** E-mail de confirmation d'adresse à l'inscription. */
export async function sendVerificationEmail(
  to: string,
  verifyUrl: string,
  locale: Locale = DEFAULT_LOCALE,
): Promise<void> {
  const t = messages[locale];
  await send({
    to,
    subject: t.verify.subject,
    html: wrap(
      t.verify.title,
      t.verify.body,
      { href: verifyUrl, label: t.verify.button },
      t.fallback,
    ),
    text: `${t.verify.text} ${verifyUrl}`,
  });
}

export interface PaymentReceipt {
  reference: string;
  plan: string;
  amount: string;
  /** Date de fin d'accès déjà formatée, ou null (centre, sans échéance). */
  accessUntil: string | null;
  /** Crédits ajoutés, ou null s'ils sont gérés ailleurs (centre). */
  credits: number | null;
}

/** Reçu de paiement, en français (langue des paiements). */
export async function sendPaymentReceiptEmail(
  to: string,
  receipt: PaymentReceipt,
): Promise<void> {
  const lines = [
    `Offre : ${receipt.plan}`,
    `Montant payé : ${receipt.amount}`,
    receipt.accessUntil ? `Accès valable jusqu'au : ${receipt.accessUntil}` : null,
    receipt.credits ? `Crédits ajoutés : ${receipt.credits} (1 crédit = 1 examen complet)` : null,
    `Référence : ${receipt.reference}`,
  ].filter((line): line is string => line !== null);

  await send({
    to,
    subject: "Votre paiement est confirmé – TELC Simulator Pro",
    html: `
  <div style="font-family:system-ui,-apple-system,Segoe UI,sans-serif;max-width:520px;margin:0 auto;color:#111">
    <h2 style="font-size:18px">Paiement confirmé</h2>
    <p style="font-size:14px;line-height:1.5;color:#333">Merci. Votre accès est actif.</p>
    <p style="font-size:14px;line-height:1.7">${lines.join("<br>")}</p>
    <p style="font-size:12px;color:#777">Conservez la référence en cas de question.</p>
  </div>`,
    text: ["Paiement confirmé. Merci, votre accès est actif.", "", ...lines].join("\n"),
  });
}

/** Rappel avant la fin d'un accès payant, en français (langue des paiements). */
export async function sendRenewalReminderEmail(
  to: string,
  reminder: { endsOn: string; renewUrl: string },
): Promise<void> {
  const intro = `Votre accès payant à TELC Simulator Pro se termine le ${reminder.endsOn}.`;
  const detail =
    "Rien n’est prélevé automatiquement. Pour continuer à utiliser les examens payants après cette date, vous pouvez renouveler en un paiement.";
  await send({
    to,
    subject: `Votre accès se termine le ${reminder.endsOn} – TELC Simulator Pro`,
    html: wrap(
      "Votre accès arrive à échéance",
      `${intro}<br>${detail}`,
      { href: reminder.renewUrl, label: "Voir les offres" },
      "Si le bouton ne fonctionne pas, copiez ce lien :",
    ),
    text: `${intro}\n${detail}\n\n${reminder.renewUrl}`,
  });
}

/** Alerte d'exploitation, en texte simple, à l'adresse de l'exploitant. */
export async function sendOperatorAlertEmail(
  to: string,
  subject: string,
  lines: string[],
): Promise<void> {
  const escape = (value: string) =>
    value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  await send({
    to,
    subject,
    html: `<p>${lines.map(escape).join("<br>")}</p>`,
    text: lines.join("\n"),
  });
}

/** Lien de réinitialisation du mot de passe. */
export async function sendPasswordResetEmail(
  to: string,
  resetUrl: string,
  locale: Locale = DEFAULT_LOCALE,
): Promise<void> {
  const t = messages[locale];
  await send({
    to,
    subject: t.reset.subject,
    html: wrap(
      t.reset.title,
      t.reset.intro,
      { href: resetUrl, label: t.reset.button },
      `${t.reset.ignore}<br>${t.fallback}`,
    ),
    text: `${t.reset.intro}\n\n${resetUrl}\n\n${t.reset.ignore}`,
  });
}
