/** Espace connecté : tableau de bord, menu, paiements, résultats. */
import type { PaymentViewState } from "@/lib/payments/payment-state";

const fr = {
  nav: { overview: "Tableau de bord", results: "Résultats" },
  menu: {
    account: "Compte",
    plan: "Offre",
    balance: "Solde",
    payments: "Mes paiements",
    changePlan: "Changer d’offre",
    admin: "Administration",
    center: "Mon centre",
    signOut: "Se déconnecter",
  },
  plans: { FREE: "Gratuit", STUDENT: "Student", PREMIUM: "Premium", CENTER: "Centre" } as Record<
    string,
    string
  >,
  credits: (count: number) => `${count} crédit${count > 1 ? "s" : ""}`,
  dashboard: {
    title: "Tableau de bord",
    welcomeTitle: "Bienvenue, votre accès est actif 🎉",
    welcomeCredits: (added: number, balance: number) =>
      `${added} crédits ajoutés (1 crédit = 1 examen complet). Solde : ${balance}.`,
    accessUntil: (date: string) => `Accès jusqu’au ${date}.`,
    paymentReceived:
      "Paiement reçu. L’ouverture de l’accès peut prendre un instant : rechargez la page si besoin.",
    available: "Examens disponibles",
    balance: "Solde :",
    freeTitle: "L’offre gratuite donne accès à l’examen de démonstration seulement",
    freeText:
      "À partir de l’offre Student, débloquez tous les examens blancs et entraînez-vous dans les conditions de l’examen. 1 crédit = 1 examen complet.",
    unlock: "Débloquer",
    sessions: "Vos sessions",
  },
  startExam: {
    done: "✓ déjà passé",
    details: (level: string, minutes: number) =>
      `${level} · Épreuve écrite · ${minutes} minutes · test audio avant de commencer`,
    free: "sans crédit",
    oneCredit: "1 crédit",
    noCredits: "Plus de crédits —",
    renew: "renouveler l’offre",
    start: "Commencer un examen",
    starting: "Démarrage…",
  },
  sessions: {
    status: {
      AUDIO_CHECK: "Test audio à faire",
      IN_PROGRESS: "En cours",
      SUBMITTED: "Rendu",
      EXPIRED: "Temps écoulé",
      SCORED: "Corrigé",
    } as Record<string, string>,
    empty: "Aucune session d’examen sur cet appareil.",
    result: "Résultat",
    open: "Ouvrir",
    loading: "Chargement…",
  },
  results: {
    title: "Résultats",
    intro: "Vos sessions d’examen sur cet appareil.",
    detailTitle: "Résultat",
    none: "Aucun résultat pour cette session.",
    toSubmit: "Rendre la copie",
    scoredAt: (date: string) => `Corrigé le ${date}`,
    objective: "Partie à correction automatique (Lesen · Sprachbausteine · Hören)",
    points: "points",
    threshold: (value: number, max: number) => `Seuil de réussite (écrit) : ${value} / ${max}`,
    answered: (done: number, total: number) => `${done}/${total} répondues`,
    progressLabel: (label: string, points: number, max: number) =>
      `${label} : ${points} points sur ${max}`,
    projectionTitle: "Estimation de réussite (partie écrite)",
    secured:
      "Le seuil de réussite de l’écrit est déjà atteint avec la partie à correction automatique.",
    impossible:
      "Le seuil de réussite de l’écrit n’est plus atteignable, même avec la note maximale à l’expression écrite.",
    needed: (points: number, max: number) =>
      `Pour réussir l’écrit, il vous faut au moins ${points} points sur ${max} à l’expression écrite (Schreiben).`,
    // Même ordre que lib/scoring/pass-probability.ts.
    scenarios: ["Schreiben : 0 point", "Schreiben : 60 %", "Schreiben : maximum"],
    pass: "réussi",
    fail: "non réussi",
    writing: (label: string, words: number) =>
      `Tâche d’expression écrite prise en compte : ${label} (${words} mots) — sa correction est manuelle.`,
    noWriting: "Aucune tâche d’expression écrite rédigée.",
    noOral: "L’épreuve orale ne fait pas partie de cette simulation.",
  },
  billing: {
    title: "Mes paiements",
    currentPlan: "Offre actuelle :",
    until: (date: string) => ` · accès jusqu’au ${date}`,
    creditsAvailable: "Crédits disponibles :",
    creditRule: "(1 crédit = 1 examen complet)",
    none: "Aucun paiement pour le moment.",
    seeOffers: "Voir les offres",
    seats: (count: number) => `(${count} places)`,
    reference: "Référence :",
    follow: "Suivre ce paiement",
    question: "Une question sur un paiement ?",
    whatsappText: "Bonjour, j’ai une question sur un paiement TELC Simulator Pro.",
    whatsappLink: "Écrivez-nous sur WhatsApp",
  },
  paymentState: {
    waiting: "En attente de confirmation",
    success: "Payé",
    failed: "Échoué",
    expired: "Expiré (non confirmé)",
  } as Record<PaymentViewState, string>,
  tracker: {
    title: "Suivi du paiement",
    centerOffer: (seats: number) => `Centre (${seats} places)`,
    whatsappText: (reference: string) =>
      `Bonjour, j’ai un problème avec mon paiement TELC Simulator Pro. Référence : ${reference}`,
    help: "J’ai payé mais rien ne s’affiche (WhatsApp)",
    waitingTitle: "En attente de votre confirmation",
    waitingText:
      "Validez la demande de paiement sur votre téléphone. Cette page se met à jour automatiquement. Ne payez pas une deuxième fois.",
    stopped:
      "La confirmation n’est pas encore arrivée. Si votre compte a été débité, ne payez pas à nouveau : vérifiez ci-dessous ou écrivez-nous.",
    successTitle: "Paiement confirmé",
    successText: "Votre accès est actif. Redirection…",
    failedTitle: "Paiement non abouti",
    failedText:
      "La transaction a échoué ou a été annulée. Si votre compte a tout de même été débité, écrivez-nous avant de réessayer.",
    expiredTitle: "Aucune confirmation reçue",
    expiredText:
      "Nous n’avons pas reçu la confirmation de ce paiement dans le délai prévu. Si votre compte a été débité, ne payez pas à nouveau : écrivez-nous avec la référence. Une confirmation tardive reste prise en compte.",
    offline: "Réseau indisponible, nouvel essai en cours.",
    toExams: "Accéder à mes examens",
    checkAgain: "Vérifier à nouveau",
    retry: "Réessayer",
  },
};

const de: typeof fr = {
  nav: { overview: "Übersicht", results: "Ergebnisse" },
  menu: {
    account: "Konto",
    plan: "Plan",
    balance: "Guthaben",
    payments: "Meine Zahlungen",
    changePlan: "Plan ändern",
    admin: "Administration",
    center: "Mein Zentrum",
    signOut: "Abmelden",
  },
  plans: { FREE: "Free", STUDENT: "Student", PREMIUM: "Premium", CENTER: "Center" },
  credits: (count) => `${count} Credit${count === 1 ? "" : "s"}`,
  dashboard: {
    title: "Übersicht",
    welcomeTitle: "Willkommen, Ihr Zugang ist aktiv 🎉",
    welcomeCredits: (added, balance) =>
      `${added} Credits gutgeschrieben (1 Credit = 1 komplette Prüfung). Guthaben: ${balance}.`,
    accessUntil: (date) => `Zugang bis ${date}.`,
    paymentReceived:
      "Zahlung erhalten. Die Freischaltung kann einen Moment dauern; laden Sie die Seite bei Bedarf neu.",
    available: "Verfügbare Prüfungen",
    balance: "Guthaben:",
    freeTitle: "Nur der Demo-Modelltest im Free-Plan",
    freeText:
      "Schalten Sie ab dem Plan Student alle Modelltests frei und üben Sie unter echten Prüfungsbedingungen. 1 Credit = 1 komplette Prüfung.",
    unlock: "Jetzt freischalten",
    sessions: "Ihre Sitzungen",
  },
  startExam: {
    done: "✓ bereits absolviert",
    details: (level, minutes) =>
      `${level} · Schriftliche Prüfung · ${minutes} Minuten · Audiotest vor Beginn`,
    free: "Wiederholung ohne Credit",
    oneCredit: "1 Credit",
    noCredits: "Keine Credits —",
    renew: "Plan verlängern",
    start: "Neue Prüfung starten",
    starting: "Wird gestartet…",
  },
  sessions: {
    status: {
      AUDIO_CHECK: "Audiotest ausstehend",
      IN_PROGRESS: "In Bearbeitung",
      SUBMITTED: "Abgegeben",
      EXPIRED: "Zeit abgelaufen",
      SCORED: "Ausgewertet",
    },
    empty: "Noch keine Prüfungssitzungen auf diesem Gerät.",
    result: "Ergebnis",
    open: "Öffnen",
    loading: "Wird geladen…",
  },
  results: {
    title: "Ergebnisse",
    intro: "Ihre Prüfungssitzungen auf diesem Gerät.",
    detailTitle: "Ergebnis",
    none: "Für diese Sitzung liegt kein Ergebnis vor.",
    toSubmit: "Zur Abgabe",
    scoredAt: (date) => `Ausgewertet am ${date}`,
    objective: "Objektiver Teil (Lesen · Sprachbausteine · Hören)",
    points: "Punkte",
    threshold: (value, max) => `Bestehensgrenze (schriftlich): ${value} / ${max}`,
    answered: (done, total) => `${done}/${total} beantwortet`,
    progressLabel: (label, points, max) => `${label}: ${points} von ${max} Punkten`,
    projectionTitle: "Bestehensprognose (schriftlicher Teil)",
    secured: "Die schriftliche Bestehensgrenze ist bereits mit dem objektiven Teil erreicht.",
    impossible:
      "Die schriftliche Bestehensgrenze ist auch mit maximaler Schreiben-Punktzahl nicht mehr erreichbar.",
    needed: (points, max) =>
      `Zum Bestehen des schriftlichen Teils benötigen Sie mindestens ${points} von ${max} Punkten im Schreiben.`,
    scenarios: ["Schreiben: 0 Punkte", "Schreiben: 60 %", "Schreiben: Maximum"],
    pass: "bestanden",
    fail: "nicht bestanden",
    writing: (label, words) =>
      `Bewertete Schreibaufgabe: ${label} (${words} Wörter) — Korrektur erfolgt manuell.`,
    noWriting: "Keine Schreibaufgabe bearbeitet.",
    noOral: "Die mündliche Prüfung ist nicht Teil dieser Simulation.",
  },
  billing: {
    title: "Meine Zahlungen",
    currentPlan: "Aktueller Plan:",
    until: (date) => ` · Zugang bis ${date}`,
    creditsAvailable: "Verfügbare Credits:",
    creditRule: "(1 Credit = 1 komplette Prüfung)",
    none: "Noch keine Zahlungen.",
    seeOffers: "Angebote ansehen",
    seats: (count) => `(${count} Plätze)`,
    reference: "Referenz:",
    follow: "Zahlung verfolgen",
    question: "Fragen zu einer Zahlung?",
    whatsappText: "Hallo, ich habe eine Frage zu einer Zahlung bei TELC Simulator Pro.",
    whatsappLink: "Schreiben Sie uns auf WhatsApp",
  },
  paymentState: {
    waiting: "Bestätigung ausstehend",
    success: "Bezahlt",
    failed: "Fehlgeschlagen",
    expired: "Abgelaufen (nicht bestätigt)",
  },
  tracker: {
    title: "Zahlungsstatus",
    centerOffer: (seats) => `Center (${seats} Plätze)`,
    whatsappText: (reference) =>
      `Hallo, ich habe ein Problem mit meiner Zahlung bei TELC Simulator Pro. Referenz: ${reference}`,
    help: "Ich habe bezahlt, sehe aber nichts (WhatsApp)",
    waitingTitle: "Warten auf Ihre Bestätigung",
    waitingText:
      "Bestätigen Sie die Zahlungsanfrage auf Ihrem Telefon. Diese Seite aktualisiert sich automatisch. Zahlen Sie nicht ein zweites Mal.",
    stopped:
      "Die Bestätigung ist noch nicht eingetroffen. Wurde Ihr Konto belastet, zahlen Sie nicht erneut: Prüfen Sie unten oder schreiben Sie uns.",
    successTitle: "Zahlung bestätigt",
    successText: "Ihr Zugang ist aktiv. Weiterleitung…",
    failedTitle: "Zahlung nicht abgeschlossen",
    failedText:
      "Die Transaktion ist fehlgeschlagen oder wurde abgebrochen. Wurde Ihr Konto dennoch belastet, schreiben Sie uns, bevor Sie es erneut versuchen.",
    expiredTitle: "Keine Bestätigung erhalten",
    expiredText:
      "Wir haben die Bestätigung dieser Zahlung nicht rechtzeitig erhalten. Wurde Ihr Konto belastet, zahlen Sie nicht erneut: Schreiben Sie uns mit der Referenz. Eine späte Bestätigung wird weiterhin berücksichtigt.",
    offline: "Netz nicht verfügbar, neuer Versuch läuft.",
    toExams: "Zu meinen Prüfungen",
    checkAgain: "Erneut prüfen",
    retry: "Erneut versuchen",
  },
};

export const account = { fr, de };
