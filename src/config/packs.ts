/**
 * PACKS — unique source des prix, durées et contenus vendus.
 * Aucun montant ni aucune durée ne doit être écrit ailleurs. La migration
 * 20261212090000_paywall_packs insère les mêmes valeurs en base (un test
 * vérifie qu'elles concordent) : changer un prix = modifier ce fichier ET
 * ajouter une migration qui met à jour la table "Pack".
 *
 * Ce module est aussi importé par le navigateur : aucun secret ici.
 */

export type PackLevel = "B1" | "B2";
export type PackTier = "essentiel" | "reussite";
export type PackId = `${PackTier}_${"b1" | "b2"}`;

export const BRAND = "Passéo";

/**
 * Niveaux réellement en vente. B1 reste affiché « Bientôt disponible », sans
 * bouton d'achat, tant qu'aucun examen B1 complet n'est publié.
 */
export const LEVELS: { level: PackLevel; available: boolean }[] = [
  { level: "B1", available: false },
  { level: "B2", available: true },
];

export const DEFAULT_LEVEL: PackLevel = "B2";

/** `available: false` = « à venir » : jamais présenté comme inclus. */
export interface PackFeature {
  available: boolean;
  fr: string;
  de: string;
}

export interface PackTierDefinition {
  tier: PackTier;
  name: string;
  priceXaf: number;
  durationDays: number;
  recommended: boolean;
  /** La date d'examen est demandée à l'achat. */
  asksExamDate: boolean;
  features: PackFeature[];
}

const CORE_FEATURES: PackFeature[] = [
  {
    available: true,
    fr: "Tous les examens d’entraînement publiés de votre niveau, sans limite de relance",
    de: "Alle veröffentlichten Übungsprüfungen Ihres Niveaus, beliebig oft wiederholbar",
  },
  {
    available: true,
    fr: "Conditions d’examen : chronomètre et écoute unique",
    de: "Prüfungsbedingungen: Timer und einmaliges Hören",
  },
  {
    available: true,
    fr: "Correction automatique immédiate (Lesen, Sprachbausteine, Hören)",
    de: "Sofortige automatische Auswertung (Lesen, Sprachbausteine, Hören)",
  },
  {
    available: true,
    fr: "Vos résultats restent consultables après la fin du pack",
    de: "Ihre Ergebnisse bleiben auch nach Ablauf einsehbar",
  },
];

export const PACK_TIERS: PackTierDefinition[] = [
  {
    tier: "essentiel",
    name: "Essentiel",
    priceXaf: 7500,
    durationDays: 30,
    recommended: false,
    asksExamDate: false,
    features: CORE_FEATURES,
  },
  {
    tier: "reussite",
    name: "Réussite",
    priceXaf: 15000,
    durationDays: 90,
    recommended: true,
    asksExamDate: true,
    features: [
      ...CORE_FEATURES,
      {
        available: false,
        fr: "Correction de l’expression écrite (Schreiben)",
        de: "Korrektur des schriftlichen Ausdrucks (Schreiben)",
      },
    ],
  },
];

/** Garantie : conditions affichées sur la page de vente. */
export const GUARANTEE = {
  days: 7,
  maxStartedExams: 1,
  fr: "Garantie 7 jours : remboursement sur demande dans les 7 jours suivant la validation du paiement, si vous n’avez pas démarré plus d’un examen.",
  de: "7 Tage Garantie: Erstattung auf Anfrage innerhalb von 7 Tagen nach Bestätigung der Zahlung, wenn Sie höchstens eine Prüfung gestartet haben.",
} as const;

export const INDEPENDENCE_NOTICE = {
  fr: "Passéo est un service indépendant, non affilié à telc gGmbH. Sujets d’entraînement originaux.",
  de: "Passéo ist ein unabhängiger Dienst und nicht mit der telc gGmbH verbunden. Eigene Übungsaufgaben.",
} as const;

export interface Pack extends PackTierDefinition {
  id: PackId;
  level: PackLevel;
  /** En vente aujourd'hui. */
  onSale: boolean;
}

export const PACKS: Pack[] = LEVELS.flatMap(({ level, available }) =>
  PACK_TIERS.map((definition) => ({
    ...definition,
    id: `${definition.tier}_${level.toLowerCase()}` as PackId,
    level,
    onSale: available,
  })),
);

export function getPack(id: string): Pack | null {
  return PACKS.find((pack) => pack.id === id) ?? null;
}

export function formatXaf(amount: number): string {
  return `${String(amount).replace(/\B(?=(\d{3})+(?!\d))/g, " ")} FCFA`;
}
