/**
 * Interface de la préparation (/vorbereitung). Le CONTENU pédagogique
 * (titres de leçons, textes, exercices, explications) reste en allemand.
 */
import type { TrackId } from "@/content/vorbereitung/types";

const fr = {
  metaTitle: "Préparation gratuite à l’examen telc B1/B2",
  metaDescription:
    "Préparation gratuite à l’examen telc : format des épreuves, grammaire du B1 au B2, expressions utiles et vocabulaire, avec exercices corrigés immédiatement. Leçons en allemand.",
  lessonNotFound: "Leçon introuvable",
  lessonMetaTitle: (title: string, levels: string) => `${title} — préparation telc ${levels}`,
  title: "Préparation",
  intro:
    "Tout ce qui aide avant le premier examen blanc : le format de chaque épreuve, la grammaire du B1 au B2 et des expressions prêtes à l’emploi pour l’écrit. En accès libre, sans compte. Les leçons sont rédigées en allemand.",
  readyTitle: "Prêt à passer à la pratique ?",
  readyText: "La théorie est acquise : entraînez-vous maintenant avec le chronomètre et la correction.",
  toExam: "Vers l’examen blanc",
  tracks: {
    pruefungsteile: {
      label: "Épreuves de l’examen",
      description: "Format, barème et stratégie pour chaque partie de l’épreuve écrite.",
    },
    grammatik: {
      label: "Grammaire",
      description: "Des bases du B1 aux structures évaluées au B2.",
    },
    redemittel: {
      label: "Expressions et vocabulaire",
      description: "Des formules prêtes à l’emploi pour l’expression écrite, et du vocabulaire par thème.",
    },
  } as Record<TrackId, { label: string; description: string }>,
  level: "Niveau",
  allLevels: "Tous",
  doneCount: (done: number, total: number) => `${done} sur ${total} leçons terminées`,
  done: "terminée",
  minutes: (count: number) => `${count} min`,
  exercisesCount: (count: number) => `${count} exercices`,
  lastScore: (score: number, max: number) => `Dernier résultat : ${score}/${max}`,
  readingTime: (count: number) => `${count} min de lecture`,
  items: (count: number) => `${count} questions`,
  exercises: "Exercices",
  markedDone: "Leçon marquée comme terminée",
  finish: "Terminer cette leçon",
  savedAccount: "Votre progression est enregistrée sur votre compte.",
  savedBrowser:
    "Votre progression est enregistrée dans ce navigateur seulement : connectez-vous pour la conserver.",
  login: "Se connecter",
  unmark: "Retirer la marque",
  mark: "Marquer comme terminée",
  correct: "justes",
  again: "Recommencer",
  check: "Vérifier mes réponses",
  answered: (done: number, total: number) => `${done} sur ${total} répondues`,
  gap: (index: number) => `Trou ${index}`,
  verdict: { correct: "Juste", wrong: "Faux", empty: "Sans réponse" },
  solution: (text: string) => ` — bonne réponse : ${text}`,
  tip: "Conseil",
  pitfall: "Erreur fréquente",
};

const de: typeof fr = {
  metaTitle: "Vorbereitung — telc B1/B2 lernen",
  metaDescription:
    "Kostenlose Vorbereitung auf die telc-Prüfung: Prüfungsteile erklärt, Grammatik von B1 bis B2, Redemittel und Wortschatz — mit Übungen und sofortiger Korrektur.",
  lessonNotFound: "Lektion nicht gefunden",
  lessonMetaTitle: (title, levels) => `${title} — Vorbereitung telc ${levels}`,
  title: "Vorbereitung",
  intro:
    "Alles, was vor dem ersten Modelltest hilft: das Format jedes Prüfungsteils, die Grammatik von B1 bis B2 und fertige Redemittel für den schriftlichen Ausdruck. Frei zugänglich, ohne Konto.",
  readyTitle: "Bereit für den Ernstfall?",
  readyText: "Die Theorie sitzt — jetzt unter Prüfungsbedingungen mit Timer und Auswertung üben.",
  toExam: "Zum Modelltest",
  tracks: {
    pruefungsteile: {
      label: "Prüfungsteile",
      description: "Format, Bewertung und Strategie für jeden Teil der schriftlichen Prüfung.",
    },
    grammatik: {
      label: "Grammatik",
      description: "Von den B1-Grundlagen bis zu den Strukturen, die im B2 geprüft werden.",
    },
    redemittel: {
      label: "Redemittel & Wortschatz",
      description: "Fertige Bausteine für den schriftlichen Ausdruck und thematischer Wortschatz.",
    },
  },
  level: "Niveau",
  allLevels: "Alle",
  doneCount: (done, total) => `${done} von ${total} Lektionen erledigt`,
  done: "erledigt",
  minutes: (count) => `${count} Min.`,
  exercisesCount: (count) => `${count} Übungen`,
  lastScore: (score, max) => `Letztes Ergebnis: ${score}/${max}`,
  readingTime: (count) => `${count} Min. Lesezeit`,
  items: (count) => `${count} Items`,
  exercises: "Übungen",
  markedDone: "Als erledigt markiert",
  finish: "Diese Lektion abschließen",
  savedAccount: "Dein Fortschritt wird in deinem Konto gespeichert.",
  savedBrowser:
    "Dein Fortschritt wird nur in diesem Browser gespeichert — melde dich an, um ihn zu behalten.",
  login: "Anmelden",
  unmark: "Markierung entfernen",
  mark: "Als erledigt markieren",
  correct: "richtig",
  again: "Noch einmal",
  check: "Antworten prüfen",
  answered: (done, total) => `${done} von ${total} beantwortet`,
  gap: (index) => `Lücke ${index}`,
  verdict: { correct: "Richtig", wrong: "Falsch", empty: "Nicht beantwortet" },
  solution: (text) => ` — richtig ist: ${text}`,
  tip: "Tipp",
  pitfall: "Typischer Fehler",
};

export const preparation = { fr, de };
