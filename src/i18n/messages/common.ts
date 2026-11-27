/** En-têtes, pieds de page, bandeau cookies. `de: typeof fr` interdit les oublis. */
const fr = {
  meta: {
    description:
      "Entraînez-vous à l’examen telc Deutsch B1 et B2 dans des conditions proches du vrai : chronomètre, écoute unique, correction immédiate. Paiement par Orange Money.",
  },
  nav: {
    preparation: "Préparation",
    pricing: "Tarifs",
    login: "Connexion",
    register: "S’inscrire",
    app: "Mon espace",
  },
  footer: {
    tagline: "TELC Simulator Pro — simulation de l’examen telc Deutsch B1/B2.",
    notAffiliated:
      "Service indépendant, non affilié à telc gGmbH. « telc » est une marque de telc gGmbH.",
  },
  legal: {
    label: "Informations légales et aide",
    links: {
      "/faq": "FAQ",
      "/contact": "Contact",
      "/cgv": "CGU / CGV",
      "/remboursement": "Remboursement et crédits",
      "/confidentialite": "Confidentialité",
      "/mentions-legales": "Mentions légales",
    } as Record<string, string>,
  },
  cookies: {
    text: "Ce site utilise seulement les cookies nécessaires à la connexion, à la langue et à l’examen.",
    more: "En savoir plus",
    ok: "Compris",
  },
};

const de: typeof fr = {
  meta: {
    description:
      "Trainieren Sie für telc Deutsch B1 und B2 unter realistischen Bedingungen: Timer, einmaliges Hören, sofortige Auswertung. Bezahlung mit Orange Money.",
  },
  nav: {
    preparation: "Vorbereitung",
    pricing: "Preise",
    login: "Anmelden",
    register: "Registrieren",
    app: "Zur App",
  },
  footer: {
    tagline: "TELC Simulator Pro — Prüfungssimulation für telc Deutsch B1/B2.",
    notAffiliated:
      "Unabhängiges Angebot, kein offizielles Produkt der telc gGmbH. „telc“ ist eine Marke der telc gGmbH.",
  },
  legal: {
    label: "Rechtliches und Hilfe (auf Französisch)",
    links: {
      "/faq": "Häufige Fragen",
      "/contact": "Kontakt",
      "/cgv": "AGB",
      "/remboursement": "Erstattung und Credits",
      "/confidentialite": "Datenschutz",
      "/mentions-legales": "Impressum",
    },
  },
  cookies: {
    text: "Diese Website verwendet nur Cookies, die für Anmeldung, Sprache und Prüfung nötig sind.",
    more: "Mehr erfahren",
    ok: "Verstanden",
  },
};

export const common = { fr, de };
