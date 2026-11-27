/**
 * E-mails de compte, dans la langue choisie au moment de la demande.
 * Le REÇU de paiement reste en français (lib/email.ts) : il part d'un
 * webhook, sans visiteur, et la langue n'est pas enregistrée sur le compte.
 */
const fr = {
  fallback: "Si le bouton ne fonctionne pas, copiez ce lien :",
  verify: {
    subject: "Confirmez votre adresse e-mail – TELC Simulator Pro",
    title: "Bienvenue sur TELC Simulator Pro",
    body: "Confirmez votre adresse e-mail pour activer votre compte. Le lien est valable 24 heures.",
    button: "Confirmer mon adresse",
    text: "Confirmez votre adresse e-mail :",
  },
  reset: {
    subject: "Réinitialiser votre mot de passe – TELC Simulator Pro",
    title: "Nouveau mot de passe",
    intro:
      "Vous avez demandé à changer votre mot de passe. Ce lien est valable 30 minutes et ne fonctionne qu'une fois.",
    ignore:
      "Si vous n'êtes pas à l'origine de cette demande, ignorez cet e-mail : votre mot de passe ne change pas.",
    button: "Choisir un nouveau mot de passe",
  },
};

const de: typeof fr = {
  fallback: "Falls der Button nicht funktioniert, kopieren Sie diesen Link:",
  verify: {
    subject: "Bestätigen Sie Ihre E-Mail-Adresse – TELC Simulator Pro",
    title: "Willkommen bei TELC Simulator Pro",
    body: "Bitte bestätigen Sie Ihre E-Mail-Adresse, um Ihr Konto zu aktivieren. Der Link ist 24 Stunden gültig.",
    button: "E-Mail bestätigen",
    text: "Bestätigen Sie Ihre E-Mail-Adresse:",
  },
  reset: {
    subject: "Passwort zurücksetzen – TELC Simulator Pro",
    title: "Neues Passwort",
    intro:
      "Sie möchten Ihr Passwort ändern. Dieser Link ist 30 Minuten gültig und funktioniert nur einmal.",
    ignore:
      "Falls die Anfrage nicht von Ihnen stammt, ignorieren Sie diese E-Mail: Ihr Passwort bleibt unverändert.",
    button: "Neues Passwort wählen",
  },
};

export const email = { fr, de };
