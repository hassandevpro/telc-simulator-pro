/** Connexion, inscription, mot de passe : écrans et réponses de l'API. */
const fr = {
  fields: {
    name: "Nom",
    email: "E-mail",
    phone: "Téléphone (WhatsApp)",
    password: "Mot de passe",
    confirm: "Confirmez le mot de passe",
  },
  validation: {
    name: "Indiquez votre nom.",
    email: "Indiquez une adresse e-mail valide.",
    phone: "Indiquez un numéro de téléphone valide.",
    passwordRequired: "Indiquez votre mot de passe.",
    passwordLength: "8 caractères minimum.",
    mismatch: "Les deux mots de passe sont différents.",
  },
  network: "Connexion interrompue. Vérifiez votre réseau, puis réessayez.",
  or: "ou",
  login: {
    title: "Connexion",
    submit: "Se connecter",
    submitting: "Connexion…",
    failed:
      "Connexion impossible : e-mail ou mot de passe incorrect, ou adresse pas encore confirmée.",
    resend: "Renvoyer l’e-mail de confirmation",
    resendNeedsEmail: "Saisissez d’abord votre adresse e-mail.",
    resent:
      "Si un compte non confirmé existe pour cette adresse, un e-mail vient d’être envoyé.",
    google: "Se connecter avec Google",
    forgot: "Mot de passe oublié ?",
    noAccount: "Pas encore de compte ?",
    register: "S’inscrire",
    passwordReset: "Mot de passe modifié. Connectez-vous avec le nouveau.",
    verified: "Adresse confirmée. Vous pouvez vous connecter.",
    invalidLink:
      "Le lien de confirmation est invalide ou expiré. Connectez-vous et demandez-en un nouveau.",
    accountUnverified:
      "Un compte avec mot de passe existe déjà pour cette adresse, qui n’est pas encore confirmée. Connectez-vous avec votre mot de passe et confirmez votre adresse (lien ci-dessous) : la connexion avec Google sera ensuite possible.",
    googleUnverified:
      "Votre adresse n’est pas confirmée chez Google. Confirmez-la chez Google, ou inscrivez-vous avec e-mail et mot de passe.",
  },
  register: {
    title: "Créer un compte",
    submit: "Créer mon compte",
    submitting: "Création du compte…",
    failed: "Inscription impossible.",
    google: "S’inscrire avec Google",
    already: "Déjà inscrit ?",
    login: "Se connecter",
    checkTitle: "Presque terminé",
    checkBefore: "Nous avons envoyé un e-mail de confirmation à",
    checkAfter:
      "Ouvrez le lien qu’il contient pour activer votre compte, puis connectez-vous.",
    toLogin: "Aller à la connexion",
    acceptBefore: "En créant un compte (e-mail ou Google), vous acceptez les",
    terms: "conditions générales",
    and: "et la",
    privacy: "politique de confidentialité",
  },
  forgot: {
    title: "Mot de passe oublié",
    intro:
      "Saisissez votre adresse e-mail : nous vous enverrons un lien pour choisir un nouveau mot de passe.",
    submit: "Envoyer le lien",
    submitting: "Envoi…",
    failed: "Envoi impossible. Réessayez.",
    after: "Le lien est valable 30 minutes. Pensez à vérifier vos courriers indésirables.",
    back: "Retour à la connexion",
  },
  reset: {
    title: "Nouveau mot de passe",
    password: "Nouveau mot de passe (8 caractères minimum)",
    submit: "Enregistrer",
    submitting: "Enregistrement…",
    failed: "Réinitialisation impossible. Réessayez.",
    incomplete: "Lien incomplet. Ouvrez le lien reçu par e-mail.",
    newLink: "Demander un nouveau lien",
  },
  api: {
    tooMany: "Trop de tentatives. Réessayez plus tard.",
    invalidRegistration:
      "Informations invalides : mot de passe de 8 caractères minimum et numéro de téléphone valide.",
    alreadyRegistered: "Cette adresse e-mail est déjà inscrite.",
    registrationUnavailable: "Inscription momentanément impossible.",
    invalidEmail: "Adresse e-mail invalide.",
    forgotSent:
      "Si un compte existe pour cette adresse, un e-mail avec un lien de réinitialisation vient d’être envoyé.",
    resetInvalidInput: "Lien invalide, ou mot de passe trop court (8 caractères minimum).",
    resetInvalidLink:
      "Ce lien est invalide, expiré ou déjà utilisé. Demandez-en un nouveau.",
  },
};

const de: typeof fr = {
  fields: {
    name: "Name",
    email: "E-Mail",
    phone: "Telefon (WhatsApp)",
    password: "Passwort",
    confirm: "Passwort wiederholen",
  },
  validation: {
    name: "Bitte Ihren Namen angeben.",
    email: "Bitte eine gültige E-Mail-Adresse angeben.",
    phone: "Bitte eine gültige Telefonnummer angeben.",
    passwordRequired: "Bitte das Passwort angeben.",
    passwordLength: "Mindestens 8 Zeichen.",
    mismatch: "Die Passwörter stimmen nicht überein.",
  },
  network: "Verbindung unterbrochen. Prüfen Sie Ihr Netz und versuchen Sie es erneut.",
  or: "oder",
  login: {
    title: "Anmelden",
    submit: "Anmelden",
    submitting: "Wird angemeldet…",
    failed:
      "Anmeldung fehlgeschlagen. E-Mail/Passwort falsch — oder E-Mail noch nicht bestätigt.",
    resend: "Bestätigungs-E-Mail erneut senden",
    resendNeedsEmail: "Bitte zuerst Ihre E-Mail-Adresse eingeben.",
    resent:
      "Falls ein Konto existiert und noch nicht bestätigt ist, wurde eine E-Mail gesendet.",
    google: "Mit Google anmelden",
    forgot: "Passwort vergessen?",
    noAccount: "Noch kein Konto?",
    register: "Registrieren",
    passwordReset: "Passwort geändert. Melden Sie sich mit dem neuen an.",
    verified: "E-Mail bestätigt. Sie können sich jetzt anmelden.",
    invalidLink:
      "Der Bestätigungslink ist ungültig oder abgelaufen. Melden Sie sich an und fordern Sie einen neuen Link an.",
    accountUnverified:
      "Für diese E-Mail-Adresse existiert bereits ein Konto mit Passwort, dessen Adresse noch nicht bestätigt ist. Melden Sie sich mit Ihrem Passwort an und bestätigen Sie Ihre E-Mail-Adresse (Link unten) — danach ist auch „Mit Google“ möglich.",
    googleUnverified:
      "Ihre E-Mail-Adresse ist bei Google nicht bestätigt. Bitte bestätigen Sie sie bei Google oder registrieren Sie sich mit E-Mail und Passwort.",
  },
  register: {
    title: "Registrieren",
    submit: "Konto erstellen",
    submitting: "Wird registriert…",
    failed: "Registrierung fehlgeschlagen.",
    google: "Mit Google registrieren",
    already: "Bereits registriert?",
    login: "Anmelden",
    checkTitle: "Fast geschafft",
    checkBefore: "Wir haben eine Bestätigungs-E-Mail gesendet an",
    checkAfter:
      "Öffnen Sie den Link darin, um Ihr Konto zu aktivieren, und melden Sie sich anschließend an.",
    toLogin: "Zur Anmeldung",
    acceptBefore: "Mit der Kontoerstellung (E-Mail oder Google) akzeptieren Sie die",
    terms: "AGB (auf Französisch)",
    and: "und die",
    privacy: "Datenschutzerklärung",
  },
  forgot: {
    title: "Passwort vergessen",
    intro:
      "Geben Sie Ihre E-Mail-Adresse ein: Wir senden Ihnen einen Link, um ein neues Passwort zu wählen.",
    submit: "Link senden",
    submitting: "Wird gesendet…",
    failed: "Senden nicht möglich. Bitte erneut versuchen.",
    after: "Der Link ist 30 Minuten gültig. Prüfen Sie auch Ihren Spam-Ordner.",
    back: "Zurück zur Anmeldung",
  },
  reset: {
    title: "Neues Passwort",
    password: "Neues Passwort (mindestens 8 Zeichen)",
    submit: "Speichern",
    submitting: "Wird gespeichert…",
    failed: "Zurücksetzen nicht möglich. Bitte erneut versuchen.",
    incomplete: "Unvollständiger Link. Öffnen Sie den Link aus der E-Mail.",
    newLink: "Neuen Link anfordern",
  },
  api: {
    tooMany: "Zu viele Versuche. Bitte später erneut versuchen.",
    invalidRegistration:
      "Ungültige Angaben. Passwort: mindestens 8 Zeichen; bitte auch eine gültige Telefonnummer angeben.",
    alreadyRegistered: "Diese E-Mail-Adresse ist bereits registriert.",
    registrationUnavailable: "Registrierung derzeit nicht möglich.",
    invalidEmail: "Ungültige E-Mail-Adresse.",
    forgotSent:
      "Falls ein Konto für diese Adresse existiert, wurde eine E-Mail mit einem Link zum Zurücksetzen gesendet.",
    resetInvalidInput: "Ungültiger Link oder zu kurzes Passwort (mindestens 8 Zeichen).",
    resetInvalidLink:
      "Dieser Link ist ungültig, abgelaufen oder bereits verwendet. Fordern Sie einen neuen an.",
  },
};

export const auth = { fr, de };
