/** Titres pour les moteurs de recherche, pages d'erreur et de chargement. */

const fr = {
  seo: {
    home: {
      title: "Simulateur d’examen telc B1/B2 — TELC Simulator Pro",
      description:
        "Entraînez-vous à l’examen telc Deutsch B1 et B2 : démo gratuite, chronomètre, écoute unique, correction immédiate. Paiement par Orange Money.",
    },
    pricing: {
      title: "Tarifs en FCFA — TELC Simulator Pro",
      description:
        "Prix des offres en FCFA pour s’entraîner à l’examen telc B1/B2. Paiement ponctuel par Orange Money.",
    },
  },
  notFound: {
    title: "Page introuvable",
    text: "Cette adresse n’existe pas ou n’existe plus.",
    home: "Retour à l’accueil",
    preparation: "Voir la préparation gratuite",
  },
  error: {
    title: "Un problème est survenu",
    text: "La page n’a pas pu s’afficher. Vérifiez votre connexion, puis réessayez.",
    // Ne rien promettre sur un paiement : on renvoie vers l'état réel.
    payment: "Si vous étiez en train de payer, ne payez pas une deuxième fois : vérifiez d’abord « Mes paiements ».",
    retry: "Réessayer",
    home: "Retour à l’accueil",
    reference: "Référence à communiquer au support :",
  },
  loading: "Chargement…",
};

const de: typeof fr = {
  seo: {
    home: {
      title: "telc B1/B2 Prüfungssimulator — TELC Simulator Pro",
      description:
        "Üben Sie für telc Deutsch B1 und B2: kostenlose Demo, Timer, einmaliges Hören, sofortige Auswertung. Bezahlung mit Orange Money.",
    },
    pricing: {
      title: "Preise in FCFA — TELC Simulator Pro",
      description:
        "Preise in FCFA für das Training zur Prüfung telc B1/B2. Einmalige Zahlung mit Orange Money.",
    },
  },
  notFound: {
    title: "Seite nicht gefunden",
    text: "Diese Adresse existiert nicht oder nicht mehr.",
    home: "Zur Startseite",
    preparation: "Zur kostenlosen Vorbereitung",
  },
  error: {
    title: "Etwas ist schiefgelaufen",
    text: "Die Seite konnte nicht angezeigt werden. Prüfen Sie Ihre Verbindung und versuchen Sie es erneut.",
    payment: "Falls Sie gerade bezahlt haben: Bitte nicht erneut bezahlen, sondern zuerst „Meine Zahlungen“ prüfen.",
    retry: "Erneut versuchen",
    home: "Zur Startseite",
    reference: "Referenz für den Support:",
  },
  loading: "Wird geladen…",
};

export const system = { fr, de };
