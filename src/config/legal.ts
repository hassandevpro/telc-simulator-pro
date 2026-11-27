/**
 * Informations juridiques de l'éditeur — SEUL fichier à remplir avant la mise
 * en production. Un champ à `null` s'affiche « [à compléter : …] » sur les
 * pages légales : rien n'est inventé à sa place.
 */

export const LEGAL_FIELDS = {
  publisherName: "nom ou raison sociale de l’éditeur",
  legalForm: "forme juridique (ou « personne physique »)",
  registration: "numéro RCCM, ou « non immatriculé » si c’est le cas",
  taxId: "numéro d’identifiant unique (NIU)",
  address: "adresse postale complète",
  publicationDirector: "nom du responsable de la publication",
  contactEmail: "adresse e-mail de contact",
  databaseRegion: "pays d’hébergement de la base de données",
  dataRetention: "durée de conservation des comptes, résultats et paiements",
  moneyRefundPolicy:
    "conditions de remboursement en argent d’un achat non utilisé (délai, cas acceptés, moyen)",
  applicableLaw: "droit applicable et juridiction compétente",
  effectiveDate: "date d’entrée en vigueur de ces textes",
} as const;

export type LegalField = keyof typeof LEGAL_FIELDS;

export const LEGAL_INFO: Record<LegalField, string | null> = {
  publisherName: null,
  legalForm: null,
  registration: null,
  taxId: null,
  address: null,
  publicationDirector: null,
  contactEmail: null,
  databaseRegion: null,
  dataRetention: null,
  moneyRefundPolicy: null,
  applicableLaw: null,
  effectiveDate: null,
};

/** Champs encore vides : à vider avant la mise en production. */
export function missingLegalFields(): LegalField[] {
  return (Object.keys(LEGAL_FIELDS) as LegalField[]).filter(
    (field) => !LEGAL_INFO[field]?.trim(),
  );
}

/** Pages légales et d'aide, dans l'ordre du pied de page. */
export const LEGAL_PAGES = [
  { href: "/faq", label: "FAQ" },
  { href: "/contact", label: "Contact" },
  { href: "/cgv", label: "CGU / CGV" },
  { href: "/remboursement", label: "Remboursement et crédits" },
  { href: "/confidentialite", label: "Confidentialité" },
  { href: "/mentions-legales", label: "Mentions légales" },
] as const;

export const NOT_AFFILIATED_FR =
  "Service indépendant, non affilié à telc gGmbH. « telc » est une marque de telc gGmbH.";
