/** Page d'accueil. Les prix et crédits viennent de la configuration, jamais d'ici. */
const fr = {
  eyebrow: "telc Deutsch B1 · B2 — simulation d’examen",
  title: "Entraînez-vous dans les vraies conditions de l’examen.",
  intro:
    "TELC Simulator Pro reproduit l’environnement de l’examen telc numérique : même déroulement, même navigation, même pression du temps. Et avant cela, une préparation gratuite avec grammaire, expressions utiles et exercices. L’examen est en allemand.",
  tryDemo: "Essayer la démo gratuite",
  toDashboard: "Aller à mes examens",
  seePrices: "Voir les tarifs",
  demoNote: (credits: number) => `Compte gratuit, ${credits} crédits offerts, sans paiement.`,
  previewTitle: "L’examen tel que vous le verrez",
  previewCaption:
    "Capture réelle de l’examen de démonstration. Comme à l’examen, l’interface est en allemand.",
  previewAlt:
    "Écran de l’examen de démonstration : navigation par parties, temps restant, texte de compréhension écrite.",
  pricesTitle: "Tarifs",
  perDays: (days: number) => `pour ${days} jours`,
  creditsIncluded: (credits: number) => `${credits} examens complets (crédits)`,
  oneOff: "Paiement ponctuel : rien n’est prélevé ensuite.",
  centerPrice: (price: string) => `Écoles et centres : ${price} par place et par mois.`,
  choose: "Voir l’offre et payer",
  paymentTitle: "Paiement",
  orange: "Orange Money",
  available: "disponible",
  mtn: "MTN MoMo",
  soon: "pas encore disponible",
  paymentNote: "Vous confirmez le paiement sur votre téléphone.",
  faqTitle: "Questions fréquentes",
  faq: (demoCredits: number, days: number, mtnEnabled: boolean) => [
    {
      q: "La démo est-elle vraiment gratuite ?",
      a: `Oui. Créez un compte : vous recevez ${demoCredits} crédits pour l’examen de démonstration, sans paiement.`,
    },
    {
      q: "Qu’est-ce qu’un crédit ?",
      a: "1 crédit = 1 examen complet, débité au démarrage du chronomètre après votre confirmation. Refaire un examen déjà remis ne coûte aucun crédit (avec un accès valable pour un examen payant).",
    },
    {
      q: "Comment payer ?",
      a: mtnEnabled
        ? "Avec Orange Money ou MTN MoMo : saisissez votre numéro puis confirmez sur votre téléphone."
        : "Avec Orange Money : saisissez votre numéro puis confirmez sur votre téléphone. MTN MoMo n’est pas encore disponible.",
    },
    {
      q: "Est-ce un abonnement automatique ?",
      a: `Non. Chaque paiement ouvre ${days} jours d’accès, et rien n’est prélevé ensuite.`,
    },
    {
      q: "Puis-je m’entraîner sur un téléphone ?",
      a: "Oui. Sur un petit écran, il faut faire défiler le menu des parties et les longs textes. Pour l’expression écrite, un ordinateur est plus confortable.",
    },
    {
      q: "La partie écrite est-elle corrigée ?",
      a: "Elle n’est pas corrigée automatiquement. Les parties à réponses fermées sont corrigées dès la remise.",
    },
  ],
  allQuestions: "Toutes les questions",
  finalTitle: "Voyez où vous en êtes avant le jour de l’examen.",
  whatsapp: "Une question ? WhatsApp",
  whatsappText: "Bonjour, j’ai une question sur TELC Simulator Pro.",
  whyTitle: "Pourquoi c’est comme au vrai examen",
  features: [
    {
      title: "Un chronomètre impossible à tricher",
      text: "Le temps d’examen court dès que le test audio est validé. Recharger la page ne remet rien à zéro, comme au centre d’examen.",
    },
    {
      title: "Compréhension orale : une SEULE écoute",
      text: "Impossible de mettre en pause ou de revenir en arrière. La navigation est bloquée pendant la lecture : on répond en écoutant.",
    },
    {
      title: "Déroulement et numérotation de l’examen",
      text: "Lesen 1–20, Sprachbausteine 21–40, Hören 41–60, Schreiben avec le choix A/B : la structure et le barème suivent le format telc.",
    },
    {
      title: "Correction immédiate",
      text: "Points par partie, seuil de réussite et estimation honnête : combien de points manquent encore à l’écrit pour réussir ?",
    },
    {
      title: "Sauvegarde automatique",
      text: "Chaque réponse est enregistrée au fur et à mesure. En cas de panne ou de fermeture accidentelle, vous reprenez où vous étiez.",
    },
    {
      title: "Pour les écoles de langue",
      text: "Achetez des places pour vos candidats, invitez-les avec un lien et suivez les inscriptions.",
    },
  ],
  preparationTitle: "Préparation — en accès libre",
  preparationCount: (lessons: number, exercises: number) =>
    `${lessons} leçons · ${exercises} exercices · sans compte`,
  preparationIntro:
    "Avant le premier examen blanc : le format de chaque épreuve, la grammaire du B1 au B2 et des expressions prêtes à l’emploi pour l’écrit, avec des exercices corrigés immédiatement. Les leçons sont rédigées en allemand.",
  lessons: (count: number) => `${count} leçons`,
  howTitle: "Comment ça se passe",
  steps: [
    {
      title: "Test audio",
      text: "Vérifiez vos écouteurs, réglez le volume et confirmez : le temps d’examen ne commence qu’ensuite.",
    },
    {
      title: "Examen",
      text: "140 minutes en B2, 150 en B1 : lecture, éléments de la langue, écoute (une seule fois) et expression écrite, avec un chronomètre global.",
    },
    {
      title: "Résultat",
      text: "Rendez votre copie, obtenez la correction et voyez votre niveau, partie par partie.",
    },
  ],
};

const de: typeof fr = {
  eyebrow: "telc Deutsch B1 · B2 — Prüfungssimulation",
  title: "Trainieren Sie unter echten Prüfungsbedingungen.",
  intro:
    "TELC Simulator Pro reproduziert die digitale telc-Prüfungsumgebung: derselbe Ablauf, dieselbe Navigation, derselbe Zeitdruck. Davor: eine freie Vorbereitung mit Grammatik, Redemitteln und Übungen.",
  tryDemo: "Demo kostenlos testen",
  toDashboard: "Zu meinen Prüfungen",
  seePrices: "Preise ansehen",
  demoNote: (credits) => `Kostenloses Konto, ${credits} Gratis-Credits, keine Zahlung.`,
  previewTitle: "So sieht die Prüfung aus",
  previewCaption:
    "Echte Aufnahme des Demo-Modelltests. Wie in der Prüfung ist die Oberfläche auf Deutsch.",
  previewAlt:
    "Bildschirm des Demo-Modelltests: Navigation nach Teilen, verbleibende Zeit, Lesetext.",
  pricesTitle: "Preise",
  perDays: (days) => `für ${days} Tage`,
  creditsIncluded: (credits) => `${credits} komplette Prüfungen (Credits)`,
  oneOff: "Einmalige Zahlung: Danach wird nichts abgebucht.",
  centerPrice: (price) => `Schulen und Zentren: ${price} pro Platz und Monat.`,
  choose: "Angebot ansehen und bezahlen",
  paymentTitle: "Bezahlung",
  orange: "Orange Money",
  available: "verfügbar",
  mtn: "MTN MoMo",
  soon: "noch nicht verfügbar",
  paymentNote: "Sie bestätigen die Zahlung auf Ihrem Telefon.",
  faqTitle: "Häufige Fragen",
  faq: (demoCredits, days, mtnEnabled) => [
    {
      q: "Ist die Demo wirklich kostenlos?",
      a: `Ja. Erstellen Sie ein Konto: Sie erhalten ${demoCredits} Credits für den Demo-Modelltest, ohne Zahlung.`,
    },
    {
      q: "Was ist ein Credit?",
      a: "1 Credit = 1 komplette Prüfung, abgebucht beim Start der Zeit nach Ihrer Bestätigung. Eine bereits abgegebene Prüfung wiederholen Sie ohne Credit (bei kostenpflichtigen Prüfungen mit gültigem Zugang).",
    },
    {
      q: "Wie bezahle ich?",
      a: mtnEnabled
        ? "Mit Orange Money oder MTN MoMo: Nummer eingeben und auf dem Telefon bestätigen."
        : "Mit Orange Money: Nummer eingeben und auf dem Telefon bestätigen. MTN MoMo ist noch nicht verfügbar.",
    },
    {
      q: "Ist es ein automatisches Abonnement?",
      a: `Nein. Jede Zahlung öffnet ${days} Tage Zugang, danach wird nichts abgebucht.`,
    },
    {
      q: "Kann ich auf dem Telefon üben?",
      a: "Ja. Auf kleinen Bildschirmen müssen Sie das Teile-Menü und lange Texte scrollen. Für das Schreiben ist ein Computer bequemer.",
    },
    {
      q: "Wird der Schreibteil korrigiert?",
      a: "Er wird nicht automatisch korrigiert. Die geschlossenen Aufgaben werden direkt nach der Abgabe ausgewertet.",
    },
  ],
  allQuestions: "Alle Fragen (auf Französisch)",
  finalTitle: "Sehen Sie vor dem Prüfungstag, wo Sie stehen.",
  whatsapp: "Fragen? WhatsApp",
  whatsappText: "Hallo, ich habe eine Frage zu TELC Simulator Pro.",
  whyTitle: "Warum es sich echt anfühlt",
  features: [
    {
      title: "Unverfälschbarer Prüfungstimer",
      text: "Die Prüfungszeit läuft ab dem bestätigten Audiotest — ein Neuladen der Seite setzt nichts zurück, genau wie im Prüfungszentrum.",
    },
    {
      title: "Hörverstehen: nur EINMAL",
      text: "Audios lassen sich weder pausieren noch zurückspulen. Während der Wiedergabe ist die Navigation gesperrt — geantwortet wird beim Hören.",
    },
    {
      title: "Offizieller Ablauf, offizielle Nummerierung",
      text: "Lesen 1–20, Sprachbausteine 21–40, Hören 41–60, Schreiben mit Aufgabe A/B — Struktur und Bewertung folgen dem telc-Format.",
    },
    {
      title: "Sofortige Auswertung",
      text: "Punktzahl je Teil und Sektion, Bestehensgrenze und eine ehrliche Prognose: Wie viele Schreiben-Punkte fehlen noch zum Bestehen?",
    },
    {
      title: "Automatisches Speichern",
      text: "Jede Antwort wird laufend gesichert. Absturz, Stromausfall, versehentliches Schließen — nichts geht verloren.",
    },
    {
      title: "Für Sprachschulen",
      text: "Plätze für Ihre Kandidaten buchen, per Link einladen und die Beitritte im Blick behalten.",
    },
  ],
  preparationTitle: "Vorbereitung — frei zugänglich",
  preparationCount: (lessons, exercises) =>
    `${lessons} Lektionen · ${exercises} Übungen · ohne Konto`,
  preparationIntro:
    "Vor dem ersten Modelltest: das Format jedes Prüfungsteils, die Grammatik von B1 bis B2 und fertige Redemittel für den schriftlichen Ausdruck — mit Übungen, die sofort korrigiert werden.",
  lessons: (count) => `${count} Lektionen`,
  howTitle: "So läuft es ab",
  steps: [
    {
      title: "Audiotest",
      text: "Kopfhörer prüfen, Lautstärke einstellen, bestätigen — erst dann beginnt die Prüfungszeit.",
    },
    {
      title: "Prüfung",
      text: "140 Minuten (B2) bzw. 150 (B1): Lesen, Sprachbausteine, Hören (einmalige Wiedergabe) und Schreiben — mit globalem Timer.",
    },
    {
      title: "Ergebnis",
      text: "Abgeben, sofort auswerten lassen und sehen, wo Sie stehen — Teil für Teil.",
    },
  ],
};

export const landing = { fr, de };
