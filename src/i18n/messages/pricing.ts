/**
 * Tarifs et paiement : page /pricing, formulaires, réponses des routes de
 * paiement. Les PRIX ne sont pas ici : config/plans.ts (affichage) et
 * config/pricing.ts (facturation).
 */
import { CENTER_CREDITS_PER_SEAT, PLAN_CREDITS } from "@/config/credits";
import { PLAN_PRICES } from "@/config/pricing";

interface PlanText {
  period: string;
  description: string;
  features: string[];
}

const fr = {
  welcomeTitle: "Bienvenue, votre compte est actif",
  welcomeText:
    "Vous commencez avec 2 crédits gratuits. Débloquez maintenant tous les examens blancs : choisissez votre offre ci-dessous.",
  title: "Tarifs",
  intro:
    "Commencez gratuitement avec 2 crédits. 1 crédit = 1 examen complet ; refaire un examen déjà passé ne coûte aucun crédit. Pour aller plus loin :",
  recommended: "Recommandé",
  plans: {
    STUDENT: {
      period: `pour ${PLAN_PRICES.STUDENT.durationDays} jours`,
      description: "Pour les candidats individuels.",
      features: [
        "Tous les examens blancs publiés",
        "Environnement fidèle à l’examen",
        "Correction immédiate avec estimation de réussite",
        `${PLAN_CREDITS.STUDENT} crédits d’examen par paiement`,
        "Refaire un examen déjà passé sans crédit",
      ],
    },
    PREMIUM: {
      period: `pour ${PLAN_PRICES.STUDENT.durationDays} jours`,
      description: "Pour une préparation intensive.",
      features: [
        "Tout ce que comprend Student",
        `${PLAN_CREDITS.PREMIUM} crédits d’examen par paiement`,
        "Analyse détaillée de la progression",
        "Assistance prioritaire",
        "Accès anticipé aux nouveaux examens blancs",
      ],
    },
    CENTER: {
      period: "par place / mois",
      description: "Pour les écoles de langue et les centres d’examen.",
      features: [
        "Quota selon le nombre d’étudiants",
        `${CENTER_CREDITS_PER_SEAT} crédits par place et par mois (réserve commune)`,
        "Lien et code d’invitation pour rejoindre le centre",
        "Gestion centralisée des étudiants",
      ],
    },
  } satisfies Record<string, PlanText> as Record<"STUDENT" | "PREMIUM" | "CENTER", PlanText>,
  whatsapp: {
    title: "Vous préférez payer par WhatsApp ?",
    text: "Écrivez-nous directement pour obtenir l’accès Pro :",
    prefilled: "Bonjour, je souhaite acheter l’accès Pro du simulateur telc.",
    button: "Écrire sur WhatsApp",
  },
  methods: (stripe: boolean, flutterwave: boolean) =>
    "Paiement par Orange Money au Cameroun (en FCFA, via CamerPay)" +
    (stripe ? ", par carte bancaire (monde entier, via Stripe)" : "") +
    (flutterwave ? ", par Mobile Money dans le reste de l’Afrique (via Flutterwave)" : "") +
    " ou par WhatsApp. L’accès est ouvert pour 30 jours dès la confirmation du paiement.",
  checkout: {
    operator: "Opérateur Mobile Money",
    soon: "bientôt",
    phone: "Numéro Orange Money",
    phoneInvalid: "Saisissez les 9 chiffres de votre numéro Orange Money (6XXXXXXXX).",
    looksMtn:
      "Ce numéro ressemble à un numéro MTN. Le paiement MTN MoMo n’est pas encore disponible : vérifiez qu’il s’agit bien d’un compte Orange Money.",
    pay: (amount: string) => `Payer ${amount}`,
    opening: "Ouverture du paiement…",
    confirmOnPhone: "Vous allez recevoir une demande de confirmation sur votre téléphone.",
    acceptBefore: "En payant, vous acceptez les",
    terms: "conditions de vente",
    and: "et la politique de",
    refund: "remboursement et crédits",
    otherMethods: "Autres moyens de paiement",
    redirecting: "Redirection…",
    card: "Payer par carte bancaire",
    flutterwave: "Mobile Money (autres pays d’Afrique)",
    failed: "Paiement impossible. Réessayez.",
    network: "Connexion interrompue. Vérifiez votre réseau, puis réessayez.",
    alreadyPremium: (date: string) => `Vous avez déjà Premium (jusqu’au ${date}).`,
    alreadyPremiumText:
      "Student ne peut pas être acheté pendant un abonnement Premium actif. Prolongez Premium, ou choisissez Student après cette date.",
    extendPremium: "Prolonger Premium",
  },
  seats: {
    count: "Nombre de places (étudiants)",
    unlimited: "sans échéance",
    activeUntil: (date: string) => `Votre centre a des places actives jusqu’au ${date}`,
    renewTitle: "Renouveler pour la période suivante",
    renewText: (date: string) => `commence le ${date}, 30 jours, plein tarif.`,
    addTitle: "Ajouter des places",
    addText: (date: string) => `d’aujourd’hui au ${date}, au prorata.`,
    quoteAdd: (seats: number, until: string, days: number) =>
      `${seats} places supplémentaires d’aujourd’hui au ${until} (${days} jours, au prorata).`,
    quoteRenew: (seats: number, from: string, until: string) =>
      `${seats} places du ${from} au ${until} (30 jours).`,
    quoteNew: (seats: number, until: string) =>
      `${seats} places pour 30 jours à partir d’aujourd’hui (jusqu’au ${until}).`,
    creditsNow: (credits: number) => `${credits} crédits sont ajoutés tout de suite à la réserve.`,
    creditsLater: (credits: number, date: string) =>
      `${credits} crédits seront ajoutés à la réserve au début de la nouvelle période (${date}).`,
    choose: "Choisissez une option pour voir le prix.",
    computing: "Calcul du prix…",
  },
  api: {
    notSignedIn: "Non connecté.",
    invalidData: "Données invalides.",
    invalidPlan: "Offre invalide.",
    invalidAmount: "Montant invalide.",
    invalidPhone:
      "Numéro invalide : saisissez les 9 chiffres de votre numéro camerounais (6XXXXXXXX).",
    tooMany: "Trop de tentatives de paiement. Patientez quelques minutes avant de réessayer.",
    unavailable: "Paiement momentanément impossible. Réessayez dans quelques minutes.",
    openEndedCenter:
      "Les places de votre centre sont attribuées sans échéance. L’ajout et le renouvellement passent par l’assistance (WhatsApp), afin de préserver vos droits actuels.",
    chooseMode:
      "Votre centre a déjà des places actives. Choisissez : renouveler pour la période suivante, ou ajouter des places jusqu’à la fin de la période (au prorata).",
    openEndedPlan: (plan: string) =>
      `Votre accès (${plan}) est sans échéance. Un achat en ligne le remplacerait par une offre limitée dans le temps. Contactez l’assistance (WhatsApp) pour adapter votre accès sans rien perdre.`,
    premiumActive: (date: string) =>
      `Vous avez déjà Premium (valable jusqu’au ${date}). Student ne peut pas être acheté pendant cette période : prolongez plutôt Premium, ou attendez la date de fin.`,
  },
};

const de: typeof fr = {
  welcomeTitle: "Willkommen, Ihr Konto ist aktiv",
  welcomeText:
    "Sie starten mit 2 Gratis-Credits. Schalten Sie jetzt alle Modelltests frei: Wählen Sie unten Ihren Plan.",
  title: "Preise",
  intro:
    "Kostenlos starten mit 2 Gratis-Credits. 1 Credit = 1 komplette Prüfung; bereits absolvierte Prüfungen wiederholen Sie ohne Credit. Für mehr:",
  recommended: "Empfohlen",
  plans: {
    STUDENT: {
      period: `für ${PLAN_PRICES.STUDENT.durationDays} Tage`,
      description: "Für einzelne Kandidatinnen und Kandidaten.",
      features: [
        "Alle veröffentlichten Modelltests",
        "Originalgetreue Prüfungsumgebung",
        "Sofortige Auswertung mit Bestehensprognose",
        `${PLAN_CREDITS.STUDENT} Prüfungscredits pro Zahlung`,
        "Bereits absolvierte Prüfungen ohne Credit wiederholen",
      ],
    },
    PREMIUM: {
      period: `für ${PLAN_PRICES.STUDENT.durationDays} Tage`,
      description: "Für die intensive Prüfungsvorbereitung.",
      features: [
        "Alles aus Student",
        `${PLAN_CREDITS.PREMIUM} Prüfungscredits pro Zahlung`,
        "Detaillierte Fortschrittsauswertung",
        "Priorisierter Support",
        "Frühzugang zu neuen Modelltests",
      ],
    },
    CENTER: {
      period: "pro Platz / Monat",
      description: "Für Sprachschulen und Prüfungszentren.",
      features: [
        "Kontingent nach Anzahl Studierender",
        `${CENTER_CREDITS_PER_SEAT} Credits pro Platz und Monat (geteilter Pool)`,
        "Einladungslink + Schlüssel für den Beitritt",
        "Zentrale Verwaltung der Studierenden",
      ],
    },
  },
  whatsapp: {
    title: "Lieber per WhatsApp bezahlen?",
    text: "Schreiben Sie uns für den Pro-Zugang direkt auf WhatsApp:",
    prefilled: "Hallo, ich möchte den Pro-Zugang für den telc-Simulator kaufen.",
    button: "Auf WhatsApp schreiben",
  },
  methods: (stripe, flutterwave) =>
    "Bezahlung per Orange Money in Kamerun (in FCFA, via CamerPay)" +
    (stripe ? ", per Karte (weltweit, via Stripe)" : "") +
    (flutterwave ? ", per Mobile Money im übrigen Afrika (via Flutterwave)" : "") +
    " oder per WhatsApp. Der Zugang wird nach bestätigter Zahlung für 30 Tage freigeschaltet.",
  checkout: {
    operator: "Mobile-Money-Anbieter",
    soon: "bald",
    phone: "Orange-Money-Nummer",
    phoneInvalid: "Bitte die 9 Ziffern Ihrer Orange-Money-Nummer eingeben (6XXXXXXXX).",
    looksMtn:
      "Diese Nummer sieht nach MTN aus. MTN MoMo ist noch nicht verfügbar: Prüfen Sie, dass es sich um ein Orange-Money-Konto handelt.",
    pay: (amount) => `${amount} bezahlen`,
    opening: "Zahlung wird geöffnet…",
    confirmOnPhone: "Sie erhalten eine Bestätigungsanfrage auf Ihrem Telefon.",
    acceptBefore: "Mit der Zahlung akzeptieren Sie die",
    terms: "Verkaufsbedingungen (auf Französisch)",
    and: "und die Regeln zu",
    refund: "Erstattung und Credits",
    otherMethods: "Weitere Zahlungsarten",
    redirecting: "Weiterleitung…",
    card: "Mit Karte zahlen",
    flutterwave: "Mobile Money (übriges Afrika)",
    failed: "Zahlung nicht möglich. Bitte erneut versuchen.",
    network: "Verbindung unterbrochen. Prüfen Sie Ihr Netz und versuchen Sie es erneut.",
    alreadyPremium: (date) => `Sie haben bereits Premium (bis ${date}).`,
    alreadyPremiumText:
      "Student kann während eines aktiven Premium-Zugangs nicht gekauft werden. Verlängern Sie Premium oder wählen Sie Student nach diesem Datum.",
    extendPremium: "Premium verlängern",
  },
  seats: {
    count: "Anzahl Plätze (Studierende)",
    unlimited: "unbefristet",
    activeUntil: (date) => `Ihr Zentrum hat aktive Plätze bis ${date}`,
    renewTitle: "Nächste Periode verlängern",
    renewText: (date) => `beginnt am ${date}, 30 Tage, voller Preis.`,
    addTitle: "Zusätzliche Plätze",
    addText: (date) => `ab heute bis ${date}, anteilig berechnet.`,
    quoteAdd: (seats, until, days) =>
      `${seats} zusätzliche Plätze von heute bis ${until} (${days} Tage, anteilig).`,
    quoteRenew: (seats, from, until) => `${seats} Plätze vom ${from} bis ${until} (30 Tage).`,
    quoteNew: (seats, until) => `${seats} Plätze für 30 Tage ab heute (bis ${until}).`,
    creditsNow: (credits) => `${credits} Credits werden dem Pool sofort gutgeschrieben.`,
    creditsLater: (credits, date) =>
      `${credits} Credits werden dem Pool zu Beginn der neuen Periode (${date}) gutgeschrieben.`,
    choose: "Bitte eine Option wählen, um den Preis zu sehen.",
    computing: "Preis wird berechnet…",
  },
  api: {
    notSignedIn: "Nicht angemeldet.",
    invalidData: "Ungültige Angaben.",
    invalidPlan: "Ungültiger Plan.",
    invalidAmount: "Ungültiger Betrag.",
    invalidPhone:
      "Ungültige Nummer: Bitte die 9 Ziffern Ihrer kamerunischen Nummer eingeben (6XXXXXXXX).",
    tooMany: "Zu viele Zahlungsversuche. Bitte warten Sie einige Minuten.",
    unavailable: "Zahlung derzeit nicht möglich. Bitte in einigen Minuten erneut versuchen.",
    openEndedCenter:
      "Die Plätze Ihres Zentrums sind unbefristet vergeben. Erweiterung und Verlängerung erfolgen über den Support (WhatsApp), damit Ihre bestehenden Rechte erhalten bleiben.",
    chooseMode:
      "Ihr Zentrum hat bereits aktive Plätze. Bitte wählen Sie: nächste Periode verlängern oder zusätzliche Plätze bis zum Periodenende (anteilig).",
    openEndedPlan: (plan) =>
      `Ihr Zugang (${plan}) ist unbefristet. Ein Online-Kauf würde ihn durch einen befristeten Plan ersetzen. Bitte wenden Sie sich an den Support (WhatsApp), damit Ihr Zugang ohne Verlust angepasst wird.`,
    premiumActive: (date) =>
      `Sie haben bereits Premium (gültig bis ${date}). Student kann in dieser Zeit nicht gekauft werden. Verlängern Sie stattdessen Premium oder warten Sie das Ablaufdatum ab.`,
  },
};

export const pricing = { fr, de };
