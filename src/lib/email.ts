import "server-only";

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
    // Le texte contient des liens à jeton (mot de passe, vérification) : il
    // n'est écrit que hors production.
    const body = process.env.NODE_ENV === "production" ? "" : `\n${options.text}`;
    console.log(
      `[email] (non envoyé — RESEND_API_KEY manquante) → ${options.to} : ${options.subject}${body}`,
    );
    return;
  }
  const { Resend } = await import("resend");
  const resend = new Resend(apiKey);
  const { error } = await resend.emails.send({ from: FROM, ...options });
  if (error) throw new Error(error.message);
}

const wrap = (title: string, body: string, cta: { href: string; label: string }) => `
  <div style="font-family:system-ui,-apple-system,Segoe UI,sans-serif;max-width:520px;margin:0 auto;color:#111">
    <h2 style="font-size:18px">${title}</h2>
    <p style="font-size:14px;line-height:1.5;color:#333">${body}</p>
    <p style="margin:24px 0">
      <a href="${cta.href}" style="background:#111;color:#fff;text-decoration:none;padding:10px 18px;border-radius:6px;font-size:14px;display:inline-block">${cta.label}</a>
    </p>
    <p style="font-size:12px;color:#777">Falls der Button nicht funktioniert, kopieren Sie diesen Link:<br>${cta.href}</p>
  </div>`;

/** E-mail de confirmation d'adresse à l'inscription. */
export async function sendVerificationEmail(
  to: string,
  verifyUrl: string,
): Promise<void> {
  await send({
    to,
    subject: "Bestätigen Sie Ihre E-Mail-Adresse – TELC Simulator Pro",
    html: wrap(
      "Willkommen bei TELC Simulator Pro",
      "Bitte bestätigen Sie Ihre E-Mail-Adresse, um Ihr Konto zu aktivieren. Der Link ist 24 Stunden gültig.",
      { href: verifyUrl, label: "E-Mail bestätigen" },
    ),
    text: `Bestätigen Sie Ihre E-Mail-Adresse: ${verifyUrl}`,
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

/** Lien de réinitialisation du mot de passe, en français. */
export async function sendPasswordResetEmail(to: string, resetUrl: string): Promise<void> {
  const intro =
    "Vous avez demandé à changer votre mot de passe. Ce lien est valable 30 minutes et ne fonctionne qu'une fois.";
  const ignore =
    "Si vous n'êtes pas à l'origine de cette demande, ignorez cet e-mail : votre mot de passe ne change pas.";
  await send({
    to,
    subject: "Réinitialiser votre mot de passe – TELC Simulator Pro",
    html: `
  <div style="font-family:system-ui,-apple-system,Segoe UI,sans-serif;max-width:520px;margin:0 auto;color:#111">
    <h2 style="font-size:18px">Nouveau mot de passe</h2>
    <p style="font-size:14px;line-height:1.5;color:#333">${intro}</p>
    <p style="margin:24px 0">
      <a href="${resetUrl}" style="background:#111;color:#fff;text-decoration:none;padding:10px 18px;border-radius:6px;font-size:14px;display:inline-block">Choisir un nouveau mot de passe</a>
    </p>
    <p style="font-size:12px;color:#777">${ignore}<br>Si le bouton ne fonctionne pas, copiez ce lien :<br>${resetUrl}</p>
  </div>`,
    text: `${intro}\n\n${resetUrl}\n\n${ignore}`,
  });
}
