/** Page FAQ. La garantie et les moyens de paiement viennent de la configuration. */

export interface FaqItem {
  q: string;
  a: string;
  /** Lien inséré après `a`, suivi de `after`. */
  link?: { href: string; label: string };
  after?: string;
}

const fr = {
  title: "Questions fréquentes",
  metaTitle: "Questions fréquentes — Passéo",
  metaDescription: "Packs, paiement Orange Money, déroulement de l’examen : les réponses aux questions courantes.",
  items: (v: { notAffiliated: string; guarantee: string }): FaqItem[] => [
    {
      q: "Est-ce un site officiel de telc ?",
      a: `Non. ${v.notAffiliated} Le simulateur sert à s’entraîner : il ne délivre aucun certificat.`,
    },
    { q: "En quelle langue sont les examens ?", a: "En allemand, comme à l’examen telc Deutsch B1/B2." },
    {
      q: "Que comprend un pack ?",
      a: "Les examens d’entraînement publiés de votre niveau, sans limite de relance, pendant la durée du pack. Le détail est sur la",
      link: { href: "/packs", label: "page des packs" },
      after: ".",
    },
    {
      q: "Comment payer ?",
      a: "Par Orange Money : choisissez un pack, faites le transfert puis recopiez l’ID de transaction (vérification en général sous quelques heures en journée), ou payez avec CamerPay en confirmant sur votre téléphone.",
    },
    {
      q: "Est-ce un abonnement automatique ?",
      a: "Non. Chaque pack est un paiement unique. Rien n’est prélevé ensuite.",
    },
    { q: "Puis-je être remboursé ?", a: v.guarantee },
    {
      q: "J’ai été débité mais mon accès n’est pas actif.",
      a: "Ne payez pas une deuxième fois. Ouvrez « Mes commandes » : la vérification peut prendre quelques heures. Si rien ne change,",
      link: { href: "/contact", label: "contactez-nous" },
      after: " avec la référence du paiement.",
    },
    {
      q: "Ma connexion coupe pendant l’examen. Que se passe-t-il ?",
      a: "Le chronomètre est tenu par le serveur et continue. Reconnectez-vous et reprenez tant qu’il reste du temps. Les réponses déjà enregistrées sont conservées.",
    },
    {
      q: "Puis-je réécouter un audio ?",
      a: "Non : pendant l’examen, chaque audio se joue une seule fois. Testez votre son avant de démarrer.",
    },
    {
      q: "La partie écrite (Schreiben) est-elle corrigée ?",
      a: "Elle n’est pas corrigée automatiquement. Les parties à réponses fermées sont corrigées dès la remise.",
    },
    {
      q: "J’ai oublié mon mot de passe.",
      a: "Utilisez",
      link: { href: "/forgot-password", label: "« Mot de passe oublié »" },
      after: ". Le lien reçu par e-mail est valable 30 minutes.",
    },
  ],
};

const de: typeof fr = {
  title: "Häufige Fragen",
  metaTitle: "Häufige Fragen — Passéo",
  metaDescription: "Pakete, Bezahlung mit Orange Money, Ablauf der Prüfung: Antworten auf häufige Fragen.",
  items: (v) => [
    {
      q: "Ist das eine offizielle telc-Website?",
      a: `Nein. ${v.notAffiliated} Der Simulator dient zum Üben und stellt kein Zertifikat aus.`,
    },
    { q: "In welcher Sprache sind die Prüfungen?", a: "Auf Deutsch, wie in der Prüfung telc Deutsch B1/B2." },
    {
      q: "Was enthält ein Paket?",
      a: "Die veröffentlichten Übungsprüfungen Ihres Niveaus, beliebig oft, während der Laufzeit. Details auf der",
      link: { href: "/packs", label: "Paketseite" },
      after: ".",
    },
    {
      q: "Wie bezahle ich?",
      a: "Mit Orange Money: Paket wählen, überweisen und die Transaktions-ID eintragen (Prüfung tagsüber meist innerhalb weniger Stunden), oder mit CamerPay am Telefon bestätigen.",
    },
    {
      q: "Ist es ein automatisches Abonnement?",
      a: "Nein. Jedes Paket ist eine Einmalzahlung. Danach wird nichts abgebucht.",
    },
    { q: "Kann ich eine Erstattung bekommen?", a: v.guarantee },
    {
      q: "Der Betrag wurde abgebucht, aber mein Zugang ist nicht aktiv.",
      a: "Bezahlen Sie nicht ein zweites Mal. Öffnen Sie „Meine Bestellungen“: Die Prüfung kann einige Stunden dauern. Ändert sich nichts,",
      link: { href: "/contact", label: "kontaktieren Sie uns" },
      after: " mit der Zahlungsreferenz.",
    },
    {
      q: "Meine Verbindung bricht während der Prüfung ab. Was passiert?",
      a: "Die Zeit wird auf dem Server geführt und läuft weiter. Verbinden Sie sich erneut und machen Sie weiter, solange Zeit bleibt. Bereits gespeicherte Antworten bleiben erhalten.",
    },
    {
      q: "Kann ich ein Audio erneut hören?",
      a: "Nein: In der Prüfung wird jedes Audio nur einmal abgespielt. Testen Sie vor dem Start Ihren Ton.",
    },
    {
      q: "Wird der Teil Schreiben korrigiert?",
      a: "Er wird nicht automatisch korrigiert. Die geschlossenen Aufgaben werden direkt nach der Abgabe ausgewertet.",
    },
    {
      q: "Ich habe mein Passwort vergessen.",
      a: "Nutzen Sie",
      link: { href: "/forgot-password", label: "„Passwort vergessen“" },
      after: ". Der Link aus der E-Mail ist 30 Minuten gültig.",
    },
  ],
};

export const faq = { fr, de };
