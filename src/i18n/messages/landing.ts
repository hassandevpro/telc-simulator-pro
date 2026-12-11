/** Page de vente. Prix, durées et contenus des packs viennent de config/packs.ts. */
const fr = {
  eyebrow: "Passéo · préparation à l’examen telc Deutsch B2",
  title: "Entraînez-vous dans les vraies conditions de l’examen.",
  intro:
    "Passéo reproduit l’environnement d’un examen numérique : même déroulement, même navigation, même pression du temps. Les sujets sont en allemand.",
  choosePack: "Choisir mon pack",
  toDashboard: "Aller à mes examens",
  previewTitle: "L’examen tel que vous le verrez",
  previewCaption: "Capture réelle d’un examen d’entraînement. L’interface d’examen est en allemand.",
  previewAlt:
    "Écran d’examen : navigation par parties, temps restant, texte de compréhension écrite.",
  pricesTitle: "Les packs",
  faqTitle: "Questions fréquentes",
  faq: [
    {
      q: "Comment payer ?",
      a: "Par Orange Money. Vous pouvez faire un transfert puis recopier l’ID de transaction (nous vérifions, en général sous quelques heures en journée), ou payer avec CamerPay en confirmant sur votre téléphone.",
    },
    {
      q: "Est-ce un abonnement automatique ?",
      a: "Non. Chaque pack est un paiement unique, et rien n’est prélevé ensuite.",
    },
    {
      q: "Combien de fois puis-je passer un examen ?",
      a: "Autant de fois que vous voulez pendant la durée de votre pack, pour le niveau acheté.",
    },
    {
      q: "Que se passe-t-il à la fin du pack ?",
      a: "Vos anciens résultats restent consultables. Pour passer de nouveaux examens, il faut renouveler.",
    },
    {
      q: "Puis-je m’entraîner sur un téléphone ?",
      a: "Oui. Sur un petit écran, il faut faire défiler le menu des parties et les longs textes. Pour l’expression écrite, un ordinateur est plus confortable.",
    },
    {
      q: "La partie écrite est-elle corrigée ?",
      a: "Non, pas pour le moment. Les parties à réponses fermées sont corrigées dès la remise.",
    },
  ],
  allQuestions: "Toutes les questions",
  finalTitle: "Voyez où vous en êtes avant le jour de l’examen.",
  whatsapp: "Une question ? WhatsApp",
  whatsappText: "Bonjour, j’ai une question sur Passéo.",
  whyTitle: "Pourquoi c’est comme au vrai examen",
  features: [
    {
      title: "Un chronomètre impossible à tricher",
      text: "Le temps d’examen court dès que le test audio est validé. Recharger la page ne remet rien à zéro.",
    },
    {
      title: "Compréhension orale : une SEULE écoute",
      text: "Impossible de mettre en pause ou de revenir en arrière. La navigation est bloquée pendant la lecture.",
    },
    {
      title: "Structure et numérotation de l’examen",
      text: "Lesen 1–20, Sprachbausteine 21–40, Hören 41–60, Schreiben avec le choix A/B.",
    },
    {
      title: "Correction immédiate",
      text: "Points par partie, seuil de réussite et estimation honnête de ce qu’il manque à l’écrit.",
    },
    {
      title: "Sauvegarde automatique",
      text: "Chaque réponse est enregistrée au fur et à mesure : en cas de coupure, vous reprenez où vous étiez.",
    },
  ],
  howTitle: "Comment ça se passe",
  steps: [
    { title: "Choisissez un pack", text: "Créez votre compte et payez par Orange Money." },
    {
      title: "Passez les examens",
      text: "Test audio, puis lecture, éléments de la langue, écoute (une seule fois) et expression écrite.",
    },
    { title: "Analysez vos résultats", text: "Correction immédiate des parties à réponses fermées, partie par partie." },
  ],
};

const de: typeof fr = {
  eyebrow: "Passéo · Vorbereitung auf telc Deutsch B2",
  title: "Trainieren Sie unter echten Prüfungsbedingungen.",
  intro:
    "Passéo bildet eine digitale Prüfungsumgebung nach: derselbe Ablauf, dieselbe Navigation, derselbe Zeitdruck.",
  choosePack: "Paket wählen",
  toDashboard: "Zu meinen Prüfungen",
  previewTitle: "So sieht die Prüfung aus",
  previewCaption: "Echte Aufnahme einer Übungsprüfung.",
  previewAlt: "Prüfungsbildschirm: Navigation nach Teilen, verbleibende Zeit, Lesetext.",
  pricesTitle: "Die Pakete",
  faqTitle: "Häufige Fragen",
  faq: [
    {
      q: "Wie bezahle ich?",
      a: "Mit Orange Money. Sie überweisen und tragen die Transaktions-ID ein (wir prüfen tagsüber meist innerhalb weniger Stunden), oder Sie zahlen mit CamerPay und bestätigen am Telefon.",
    },
    {
      q: "Ist das ein Abonnement?",
      a: "Nein. Jedes Paket ist eine Einmalzahlung, danach wird nichts abgebucht.",
    },
    {
      q: "Wie oft kann ich eine Prüfung ablegen?",
      a: "Während der Laufzeit Ihres Pakets beliebig oft, auf dem gekauften Niveau.",
    },
    {
      q: "Was passiert nach Ablauf?",
      a: "Ihre bisherigen Ergebnisse bleiben einsehbar. Für neue Prüfungen müssen Sie verlängern.",
    },
    {
      q: "Kann ich am Telefon üben?",
      a: "Ja. Auf kleinen Bildschirmen müssen Sie das Teile-Menü und lange Texte scrollen. Für das Schreiben ist ein Computer bequemer.",
    },
    {
      q: "Wird der schriftliche Ausdruck korrigiert?",
      a: "Derzeit nicht. Die geschlossenen Aufgaben werden bei der Abgabe ausgewertet.",
    },
  ],
  allQuestions: "Alle Fragen",
  finalTitle: "Prüfen Sie Ihren Stand vor dem Prüfungstag.",
  whatsapp: "Fragen? WhatsApp",
  whatsappText: "Hallo, ich habe eine Frage zu Passéo.",
  whyTitle: "Warum es wie in der Prüfung ist",
  features: [
    {
      title: "Ein Timer, den man nicht austricksen kann",
      text: "Die Zeit läuft ab dem bestätigten Audiotest. Neu laden setzt nichts zurück.",
    },
    {
      title: "Hörverstehen: nur EINMAL hören",
      text: "Kein Pausieren, kein Zurückspulen. Die Navigation ist während der Wiedergabe gesperrt.",
    },
    {
      title: "Aufbau und Nummerierung",
      text: "Lesen 1–20, Sprachbausteine 21–40, Hören 41–60, Schreiben mit Wahl A/B.",
    },
    {
      title: "Sofortige Auswertung",
      text: "Punkte pro Teil, Bestehensgrenze und ehrliche Einschätzung zum Schreiben.",
    },
    {
      title: "Automatisches Speichern",
      text: "Jede Antwort wird laufend gespeichert: Nach einer Unterbrechung machen Sie dort weiter.",
    },
  ],
  howTitle: "So läuft es ab",
  steps: [
    { title: "Paket wählen", text: "Konto erstellen und mit Orange Money bezahlen." },
    {
      title: "Prüfungen ablegen",
      text: "Audiotest, dann Lesen, Sprachbausteine, Hören (einmal) und Schreiben.",
    },
    { title: "Ergebnisse auswerten", text: "Sofortige Auswertung der geschlossenen Aufgaben, Teil für Teil." },
  ],
};

export const landing = { fr, de };
