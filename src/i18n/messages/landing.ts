/** Page d'accueil. */
const fr = {
  eyebrow: "telc Deutsch B1 · B2 — simulation d’examen",
  title: "Entraînez-vous dans les vraies conditions de l’examen.",
  intro:
    "TELC Simulator Pro reproduit l’environnement de l’examen telc numérique : même déroulement, même navigation, même pression du temps. Et avant cela, une préparation gratuite avec grammaire, expressions utiles et exercices. L’examen est en allemand.",
  tryFree: "Essayer gratuitement",
  seePreparation: "Voir la préparation",
  pricing: "Tarifs",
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
  tryFree: "Kostenlos testen",
  seePreparation: "Vorbereitung ansehen",
  pricing: "Preise",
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
