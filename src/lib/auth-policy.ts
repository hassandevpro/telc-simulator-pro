/**
 * POLITIQUE D'IDENTITÉ — décisions pures, sans I/O, donc testables.
 *
 * Pourquoi un module séparé : ces règles décident qui entre dans un compte.
 * Les enfouir dans les callbacks NextAuth les rendrait pratiquement
 * intestables (il faudrait démarrer NextAuth pour vérifier une condition
 * booléenne). Ici, la décision est une fonction ; `lib/auth.ts` se contente
 * de lire la base et d'appliquer le verdict.
 *
 * Ce module ne fait AUCUN accès base, AUCUN envoi d'e-mail, et ne dépend
 * d'aucune variable d'environnement hormis l'indicateur explicite qu'on lui
 * passe en paramètre.
 */

/** Vue minimale d'un compte existant, telle que lue en base. */
export interface ExistingAccount {
  id: string;
  /** null = compte créé via Google, sans mot de passe local. */
  passwordHash: string | null;
  /** null = adresse jamais confirmée. */
  emailVerified: Date | null;
}

export type GoogleLinkDecision =
  /** Le compte existe et la connexion Google lui est rattachée. */
  | { kind: "use-existing"; userId: string }
  /** Aucun compte : il faut le créer (adresse attestée par Google). */
  | { kind: "create" }
  /** Refus — aucune écriture, aucune session ouverte. */
  | { kind: "refuse"; reason: GoogleRefusalReason };

export type GoogleRefusalReason =
  /** Google lui-même ne garantit pas l'adresse (claim email_verified faux). */
  | "google-email-unverified"
  /**
   * Un compte À MOT DE PASSE existe sur cette adresse, mais l'adresse n'a
   * jamais été confirmée. C'est exactement le scénario de prise de contrôle :
   * un tiers s'inscrit avec l'adresse d'autrui, puis attend que la
   * propriétaire se connecte avec Google pour hériter d'une session sur un
   * compte dont il connaît le mot de passe.
   */
  | "local-account-unverified";

/**
 * Décide du sort d'une connexion Google.
 *
 * Règles, dans l'ordre :
 *  1. Google doit affirmer avoir vérifié l'adresse (`email_verified`) ;
 *  2. sans compte existant → création (l'adresse est attestée par Google) ;
 *  3. compte existant SANS mot de passe local → c'est déjà un compte Google,
 *     on le réutilise ;
 *  4. compte existant AVEC mot de passe et adresse confirmée → la personne a
 *     prouvé qu'elle relève cette boîte : même personne, on réutilise ;
 *  5. compte existant AVEC mot de passe et adresse NON confirmée → refus.
 */
export function decideGoogleLink(params: {
  /** Claim `email_verified` du profil Google. `undefined` = absent = non garanti. */
  googleEmailVerified: boolean | undefined;
  existing: ExistingAccount | null;
}): GoogleLinkDecision {
  if (params.googleEmailVerified !== true) {
    return { kind: "refuse", reason: "google-email-unverified" };
  }

  const existing = params.existing;
  if (!existing) return { kind: "create" };

  // Compte Google déjà connu : aucun mot de passe local à protéger.
  if (existing.passwordHash === null) {
    return { kind: "use-existing", userId: existing.id };
  }

  // Compte à mot de passe : l'adresse doit avoir été confirmée.
  if (existing.emailVerified === null) {
    return { kind: "refuse", reason: "local-account-unverified" };
  }

  return { kind: "use-existing", userId: existing.id };
}

/**
 * Connexion par mot de passe : l'adresse doit être confirmée dès lors que la
 * vérification est exigée. Extrait du provider Credentials pour la même
 * raison que ci-dessus.
 */
export function canSignInWithPassword(params: {
  verificationRequired: boolean;
  emailVerified: Date | null;
}): boolean {
  if (!params.verificationRequired) return true;
  return params.emailVerified !== null;
}

/**
 * La vérification d'e-mail est-elle exigée ?
 *
 * Lecture CENTRALISÉE de `EMAIL_VERIFICATION_REQUIRED` : avant, la même
 * comparaison était répétée dans deux fichiers, avec le risque qu'ils
 * divergent — un compte créé « déjà vérifié » d'un côté et refusé de
 * l'autre. Opt-in explicite : seule la chaîne "true" active la contrainte,
 * pour qu'un déploiement sans expéditeur e-mail opérationnel ne verrouille
 * personne par accident.
 */
export function emailVerificationRequired(): boolean {
  return process.env.EMAIL_VERIFICATION_REQUIRED === "true";
}
