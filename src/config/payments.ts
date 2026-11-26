/**
 * Réglages du parcours de paiement Mobile Money. Aucun secret ici : ce module
 * est aussi importé par le navigateur.
 */

/**
 * MTN MoMo reste désactivé tant que CamerPay n'a pas confirmé l'identifiant
 * API exact de ce moyen de paiement (lib/payments/camerpay.ts n'utilise que
 * « orange_money », seul identifiant confirmé).
 */
export const CAMERPAY_MTN_ENABLED = false;

/**
 * Au-delà, un paiement encore PENDING est AFFICHÉ « expiré ». La base n'est
 * volontairement pas modifiée : activatePlanByRef n'active qu'un paiement
 * PENDING, et une confirmation tardive doit pouvoir ouvrir l'accès à un
 * client qui a réellement payé.
 */
export const PENDING_EXPIRY_MINUTES = 30;

/**
 * Âge maximal des paiements relus par la tâche planifiée. Plus de 24 h pour
 * qu'un passage quotidien ne laisse aucun trou entre deux exécutions.
 */
export const RECONCILE_WINDOW_HOURS = 48;

/** Page de suivi : fréquence et durée de l'interrogation automatique. */
export const STATUS_POLL_INTERVAL_MS = 3_000;
export const STATUS_POLL_MAX_MS = 3 * 60_000;
