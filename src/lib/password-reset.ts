import "server-only";
import { createHash, randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import { db } from "@/lib/db";
import { sendPasswordResetEmail } from "@/lib/email";
import { DEFAULT_LOCALE, type Locale } from "@/i18n/config";

/**
 * Réinitialisation du mot de passe. Réutilise la table VerificationToken sans
 * migration, avec une séparation STRICTE d'avec la vérification d'e-mail :
 *  - la colonne `email` vaut « reset:adresse » : demander l'un n'efface pas
 *    le jeton de l'autre ;
 *  - l'empreinte est calculée sur « reset:jeton » : un lien de vérification
 *    ne peut pas changer un mot de passe, ni l'inverse.
 * Seule l'empreinte est stockée. Usage unique, 30 minutes.
 */
export const RESET_TTL_MINUTES = 30;
const PREFIX = "reset:";

const hashToken = (token: string) =>
  createHash("sha256").update(`${PREFIX}${token}`).digest("hex");

/**
 * Envoie un lien si un compte existe. Ne renvoie RIEN : l'appelant répond de
 * la même façon dans tous les cas. Un compte créé avec Google peut aussi se
 * donner un mot de passe : recevoir le lien prouve la possession de l'adresse.
 */
export async function requestPasswordReset(
  email: string,
  origin: string,
  locale: Locale = DEFAULT_LOCALE,
): Promise<void> {
  const user = await db.user.findUnique({ where: { email }, select: { id: true } });
  if (!user) return;
  const token = randomBytes(32).toString("hex");
  const key = `${PREFIX}${email}`;
  await db.$transaction([
    db.verificationToken.deleteMany({ where: { email: key } }),
    db.verificationToken.create({
      data: {
        email: key,
        tokenHash: hashToken(token),
        expiresAt: new Date(Date.now() + RESET_TTL_MINUTES * 60_000),
      },
    }),
  ]);
  // Jeton dans le fragment (#) : il n'apparaît ni dans les journaux du
  // serveur ni dans l'en-tête Referer.
  await sendPasswordResetEmail(email, `${origin}/reset-password#token=${token}`, locale);
}

/**
 * Consomme le jeton et pose le nouveau mot de passe. La consommation est un
 * DELETE compté : de deux demandes simultanées, une seule aboutit.
 *
 * Recevoir le lien prouve la possession de l'adresse : elle est marquée
 * vérifiée par lien, ce qui autorise ensuite la connexion Google. Un mot de
 * passe posé d'avance par un tiers est remplacé au passage.
 */
export async function resetPassword(token: string, password: string): Promise<boolean> {
  const passwordHash = await bcrypt.hash(password, 10);
  return db.$transaction(async (tx) => {
    const row = await tx.verificationToken.findUnique({
      where: { tokenHash: hashToken(token) },
    });
    if (!row || !row.email.startsWith(PREFIX)) return false;
    const claimed = await tx.verificationToken.deleteMany({ where: { id: row.id } });
    if (claimed.count !== 1 || row.expiresAt.getTime() < Date.now()) return false;
    const updated = await tx.user.updateMany({
      where: { email: row.email.slice(PREFIX.length) },
      data: { passwordHash, emailVerified: new Date(), emailVerifiedBy: "LINK" },
    });
    return updated.count === 1;
  });
}
