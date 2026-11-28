import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import Google from "next-auth/providers/google";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { db } from "./db";
import { authConfig } from "./auth.config";
import {
  canSignInWithPassword,
  decideGoogleLink,
  emailVerificationRequired,
} from "./auth-policy";

const credentialsSchema = z.object({
  email: z.email(),
  password: z.string().min(1),
});

/**
 * NextAuth v5 — stratégie JWT + provider Credentials branché sur Prisma.
 * authorize : lookup par e-mail, comparaison bcrypt, embarque le rôle
 * (STUDENT | CENTER_ADMIN | SUPER_ADMIN) dans le JWT via auth.config.
 * Ce module importe Prisma : il n'est JAMAIS importé par le middleware,
 * qui n'utilise que la config edge-safe (auth.config.ts).
 */
export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  providers: [
    // Connexion / inscription via Google (OAuth). Le compte est créé ou
    // rattaché dans le callback signIn (voir ci-dessous) : stratégie JWT,
    // sans adapter Prisma, donc c'est nous qui gérons l'upsert en base.
    //
    // `allowDangerousEmailAccountLinking` a été RETIRÉ. Deux raisons :
    //  - sans adapter de base, l'option ne pilotait rien : NextAuth ne tient
    //    aucune table Account ici, la liaison est faite par notre callback
    //    signIn. La laisser laissait croire à une protection inexistante ;
    //  - la vraie garde vit désormais dans decideGoogleLink (lib/auth-policy).
    Google({}),
    Credentials({
      name: "Identifiants",
      credentials: {
        email: { label: "E-Mail", type: "email" },
        password: { label: "Passwort", type: "password" },
      },
      async authorize(credentials) {
        const parsed = credentialsSchema.safeParse(credentials);
        if (!parsed.success) return null;

        const user = await db.user.findUnique({
          where: { email: parsed.data.email.toLowerCase() },
        });
        if (!user) return null;

        // Compte Google (sans mot de passe local) : la connexion par
        // identifiants est impossible — il faut passer par « Mit Google ».
        if (!user.passwordHash) return null;

        const valid = await bcrypt.compare(
          parsed.data.password,
          user.passwordHash,
        );
        if (!valid) return null;

        // Connexion refusée tant que l'e-mail n'est pas confirmé — uniquement
        // si la vérification est exigée. Décision extraite dans auth-policy
        // pour être testable sans démarrer NextAuth.
        if (
          !canSignInWithPassword({
            verificationRequired: emailVerificationRequired(),
            emailVerified: user.emailVerified,
          })
        ) {
          return null;
        }

        return {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role,
          plan: user.plan,
        };
      },
    }),
  ],
  callbacks: {
    // On conserve les callbacks edge-safe (authorized/jwt/session) et on
    // ajoute signIn, qui a besoin de Prisma (donc vit ici, pas dans la config).
    ...authConfig.callbacks,
    /**
     * Provider Google : upsert du compte candidat (stratégie JWT, sans
     * adapter). On (re)crée l'utilisateur si besoin, puis on renseigne
     * `user.id/role/plan` avec les valeurs EN BASE pour que le JWT porte
     * notre identifiant interne (et non le « sub » Google).
     */
    async signIn({ user, account, profile }) {
      if (account?.provider !== "google") return true;
      const email = user.email?.toLowerCase();
      if (!email) return false;

      const existing = await db.user.findUnique({
        where: { email },
        select: { id: true, passwordHash: true, emailVerified: true },
      });

      const decision = decideGoogleLink({
        // Claim standard OpenID. Google ne le met à true que s'il a lui-même
        // vérifié l'adresse (comptes Workspace ou Gmail confirmés).
        googleEmailVerified: (profile as { email_verified?: boolean } | undefined)
          ?.email_verified,
        existing,
      });

      if (decision.kind === "refuse") {
        // Aucune écriture, aucune session. On renvoie vers la connexion avec
        // un motif : la personne doit d'abord confirmer son adresse par le
        // lien reçu à l'inscription. Le refus est journalisé SANS l'adresse
        // (donnée personnelle) — seul le motif importe pour le diagnostic.
        console.warn("[auth/google] liaison refusée :", decision.reason);
        return `/login?error=${decision.reason}`;
      }

      // NOTE : aucune mise à jour du compte existant ici. Ni plan, ni crédits,
      // ni rôle, ni date d'expiration — une connexion ne doit jamais modifier
      // les droits. Seule la CRÉATION écrit, et seulement si le compte
      // n'existe pas.
      const dbUser =
        decision.kind === "create"
          ? await db.user.create({
              data: {
                email,
                name: user.name ?? email.split("@")[0],
                passwordHash: null,
                role: "STUDENT",
                plan: "FREE",
                // Adresse attestée par Google (claim email_verified vérifié
                // ci-dessus) : inutile de redemander une confirmation.
                emailVerified: new Date(),
              },
              select: { id: true, role: true, plan: true },
            })
          : await db.user.findUniqueOrThrow({
              where: { id: decision.userId },
              select: { id: true, role: true, plan: true },
            });

      // On propage l'identité interne vers le JWT (callback jwt).
      user.id = dbUser.id;
      user.role = dbUser.role;
      user.plan = dbUser.plan;
      return true;
    },
  },
});
