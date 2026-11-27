/**
 * Offres commerciales — Student / Center / Premium (+ FREE implicite).
 * Noms et prix affichés ; les textes traduits sont dans
 * i18n/messages/pricing.ts. Le montant FACTURÉ est décidé côté serveur à
 * partir de config/pricing.ts (les deux doivent rester identiques).
 */

export interface PlanDefinition {
  id: "STUDENT" | "CENTER" | "PREMIUM";
  name: string;
  price: string;
  highlighted?: boolean;
}

export const PLAN_DEFINITIONS: PlanDefinition[] = [
  { id: "STUDENT", name: "Student", price: "6 500 FCFA" },
  { id: "PREMIUM", name: "Premium", price: "13 000 FCFA", highlighted: true },
  { id: "CENTER", name: "Center", price: "2 500 FCFA" },
];

/** FREE : uniquement le Modelltest de démonstration. */
export function planIncludesFullCatalog(plan: string | undefined): boolean {
  return plan !== undefined && plan !== "FREE";
}
