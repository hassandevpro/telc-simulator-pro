import "server-only";

/**
 * Moyens de paiement SECONDAIRES proposés seulement si leur clé est
 * configurée : un bouton qui mène à une erreur fait perdre la vente. Mobile
 * Money, moyen principal, reste toujours affiché. Seule la PRÉSENCE des
 * variables est testée ; aucune valeur ne quitte le serveur.
 */
export function secondaryProviders(): { stripe: boolean; flutterwave: boolean } {
  return {
    stripe: Boolean(process.env.STRIPE_SECRET_KEY),
    flutterwave: Boolean(process.env.FLW_SECRET_KEY),
  };
}
