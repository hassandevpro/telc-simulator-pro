/**
 * Règles d'authentification, sans NextAuth ni Prisma — testables telles
 * quelles. lib/auth.ts les applique.
 */
import { createHash } from "node:crypto";

/* ──────────────────────── Connexion par mot de passe ─────────────────── */

/**
 * Lecture CENTRALISÉE de `EMAIL_VERIFICATION_REQUIRED`, pour que
 * l'inscription et la connexion appliquent le même critère. Seule la chaîne
 * "true" active la contrainte : un déploiement sans envoi d'e-mails
 * opérationnel ne verrouille personne par accident.
 */
export function emailVerificationRequired(): boolean {
  return process.env.EMAIL_VERIFICATION_REQUIRED === "true";
}

export function canSignInWithPassword(params: {
  verificationRequired: boolean;
  emailVerified: Date | null;
}): boolean {
  return !params.verificationRequired || params.emailVerified !== null;
}

/* ─────────────────────────── Liaison Google ──────────────────────────── */

export interface ExistingAccount {
  passwordHash: string | null;
  /** "LINK" | "GOOGLE" | null — preuve de possession de l'adresse. */
  emailVerifiedBy: string | null;
}

export type GoogleDecision =
  | { kind: "create" }
  | { kind: "link" }
  | { kind: "refuse"; reason: "GOOGLE_EMAIL_UNVERIFIED" | "ACCOUNT_UNVERIFIED" };

/**
 * Connexion Google pour une adresse donnée.
 *
 * Le danger : un attaquant inscrit d'avance l'adresse de sa victime avec SON
 * mot de passe, sans jamais la vérifier (la vérification est facultative).
 * Si la victime se connecte ensuite avec Google et qu'on la rattache à ce
 * compte, l'attaquant garde un accès par mot de passe à un compte que la
 * victime croit le sien — et qu'elle va peut-être payer.
 *
 * Règle : on ne rattache JAMAIS un compte à mot de passe dont l'adresse n'a
 * pas été prouvée par un lien e-mail. Aucun compte existant n'est modifié
 * (ni mot de passe effacé, ni fusion) : la connexion Google est simplement
 * refusée avec une explication. Un compte créé via Google (sans mot de
 * passe) est toujours rattachable.
 */
export function decideGoogleSignIn(
  existing: ExistingAccount | null,
  googleEmailVerified: boolean,
): GoogleDecision {
  if (!googleEmailVerified) return { kind: "refuse", reason: "GOOGLE_EMAIL_UNVERIFIED" };
  if (!existing) return { kind: "create" };
  if (existing.passwordHash === null) return { kind: "link" };
  if (existing.emailVerifiedBy === "LINK") return { kind: "link" };
  return { kind: "refuse", reason: "ACCOUNT_UNVERIFIED" };
}

/* ────────────────────── Fraîcheur du rôle dans le JWT ────────────────── */

/**
 * Le rôle et le plan sont relus en base au plus tard toutes les 60 s : un
 * administrateur rétrogradé ou un compte supprimé perd ses droits en moins
 * d'une minute sur toutes les pages, et IMMÉDIATEMENT sur les routes
 * d'administration (requireAdmin relit la base à chaque appel).
 */
export const ROLE_REFRESH_MS = 60_000;

/**
 * Empreinte courte du mot de passe EN VIGUEUR, gardée dans le JWT (chiffré).
 * Si elle ne correspond plus, le mot de passe a changé : la session ouverte
 * avec l'ancien est fermée (cas d'un compte pris par un tiers puis récupéré).
 */
export function passwordFingerprint(passwordHash: string | null): string {
  return createHash("sha256").update(`pv:${passwordHash ?? ""}`).digest("hex").slice(0, 16);
}

export interface RoleToken {
  sub?: string;
  role?: string;
  plan?: string;
  pv?: string;
  checkedAt?: number;
  [key: string]: unknown;
}

export async function refreshRoleToken<T extends RoleToken>(
  token: T,
  loadUser: (
    id: string,
  ) => Promise<{ role: string; plan: string; passwordHash?: string | null } | null>,
  now: number = Date.now(),
): Promise<T | null> {
  if (!token.sub) return null;
  if (typeof token.checkedAt === "number" && now - token.checkedAt < ROLE_REFRESH_MS) {
    return token;
  }
  const fresh = await loadUser(token.sub);
  // Compte supprimé : la session est invalidée (cookie effacé).
  if (!fresh) return null;
  const refreshed = { ...token, role: fresh.role, plan: fresh.plan, checkedAt: now };
  if (fresh.passwordHash === undefined) return refreshed;
  const pv = passwordFingerprint(fresh.passwordHash);
  // Les jetons émis avant cette règle n'ont pas d'empreinte : ils sont
  // acceptés et la reçoivent maintenant.
  if (token.pv && token.pv !== pv) return null;
  return { ...refreshed, pv };
}
