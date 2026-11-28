/** Page FAQ. Les crédits, durées et moyens de paiement viennent de la configuration. */

export interface FaqItem {
  q: string;
  a: string;
  /** Lien inséré après `a`, suivi de `after`. */
  link?: { href: string; label: string };
  after?: string;
}

const fr = {
  title: "Questions fréquentes",
  metaTitle: "Questions fréquentes — TELC Simulator Pro",
  metaDescription: "Démo gratuite, crédits, paiement Mobile Money, déroulement de l’examen : les réponses aux questions courantes.",
  items: (v: { notAffiliated: string; demoCredits: number; days: number; mtn: boolean }): FaqItem[] => [
    {
      q: "Est-ce un site officiel de telc ?",
      a: `Non. ${v.notAffiliated} Le simulateur sert à s’entraîner : il ne délivre aucun certificat.`,
    },
    { q: "En quelle langue sont les examens ?", a: "En allemand, comme à l’examen telc Deutsch B1/B2." },
    {
      q: "Puis-je essayer sans payer ?",
      a: `Oui. Créez un compte : vous recevez ${v.demoCredits} crédits pour l’examen de démonstration.`,
    },
    {
      q: "Qu’est-ce qu’un crédit ?",
      a: "1 crédit = 1 examen complet. Il est débité au démarrage du chronomètre, après le test audio et votre confirmation. Refaire un examen déjà remis ne coûte rien (avec un accès valable pour un examen payant).",
    },
    {
      q: "Comment payer ?",
      a: v.mtn
        ? "Avec Orange Money ou MTN MoMo : choisissez une offre, saisissez votre numéro, puis confirmez la demande sur votre téléphone."
        : "Avec Orange Money : choisissez une offre, saisissez votre numéro, puis confirmez la demande sur votre téléphone. MTN MoMo n’est pas encore disponible. D’autres moyens sont proposés sur la page des tarifs lorsqu’ils sont actifs.",
    },
    {
      q: "Est-ce un abonnement automatique ?",
      a: `Non. Chaque paiement est ponctuel et ouvre ${v.days} jours d’accès. Rien n’est prélevé ensuite.`,
    },
    {
      q: "J’ai été débité mais mon accès n’est pas actif.",
      a: "Ne payez pas une deuxième fois. Ouvrez « Mes paiements » : la confirmation peut prendre un moment. Si rien ne change,",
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
  metaTitle: "Häufige Fragen — TELC Simulator Pro",
  metaDescription: "Kostenlose Demo, Credits, Bezahlung mit Mobile Money, Ablauf der Prüfung: Antworten auf häufige Fragen.",
  items: (v) => [
    {
      q: "Ist das eine offizielle telc-Website?",
      a: `Nein. ${v.notAffiliated} Der Simulator dient zum Üben und stellt kein Zertifikat aus.`,
    },
    { q: "In welcher Sprache sind die Prüfungen?", a: "Auf Deutsch, wie in der Prüfung telc Deutsch B1/B2." },
    {
      q: "Kann ich ohne Zahlung testen?",
      a: `Ja. Erstellen Sie ein Konto: Sie erhalten ${v.demoCredits} Credits für den Demo-Modelltest.`,
    },
    {
      q: "Was ist ein Credit?",
      a: "1 Credit = 1 komplette Prüfung. Er wird beim Start der Zeit abgebucht, nach dem Audiotest und Ihrer Bestätigung. Eine bereits abgegebene Prüfung zu wiederholen kostet nichts (bei kostenpflichtigen Prüfungen mit gültigem Zugang).",
    },
    {
      q: "Wie bezahle ich?",
      a: v.mtn
        ? "Mit Orange Money oder MTN MoMo: Angebot wählen, Nummer eingeben und die Anfrage auf dem Telefon bestätigen."
        : "Mit Orange Money: Angebot wählen, Nummer eingeben und die Anfrage auf dem Telefon bestätigen. MTN MoMo ist noch nicht verfügbar. Weitere Zahlungsarten stehen auf der Preisseite, wenn sie aktiv sind.",
    },
    {
      q: "Ist es ein automatisches Abonnement?",
      a: `Nein. Jede Zahlung ist einmalig und öffnet ${v.days} Tage Zugang. Danach wird nichts abgebucht.`,
    },
    {
      q: "Der Betrag wurde abgebucht, aber mein Zugang ist nicht aktiv.",
      a: "Bezahlen Sie nicht ein zweites Mal. Öffnen Sie „Meine Zahlungen“: Die Bestätigung kann einen Moment dauern. Ändert sich nichts,",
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
