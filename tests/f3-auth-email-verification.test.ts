/**
 * Vérification d'e-mail et liaison Google — priorité 1 de l'audit compte.
 *
 * CE QUI EST REEL ICI : la politique d'identite (lib/auth-policy) et le cycle
 * de vie des jetons (lib/verification) sont les VRAIS modules. Seule la base
 * est doublee. Un test qui simulerait la decision de liaison ne prouverait
 * rien sur la decision de liaison.
 *
 * La faille corrigee : un tiers s'inscrit avec l'adresse d'autrui (aucune
 * confirmation n'etait exigee), puis attend que la proprietaire se connecte
 * avec Google pour heriter d'une session sur un compte dont il connait le
 * mot de passe.
 */
import { test, before, beforeEach, mock } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";

/* --------------------------- Double de la base --------------------------- */

interface FakeToken {
  id: string;
  email: string;
  tokenHash: string;
  expiresAt: Date;
}

let tokens: FakeToken[] = [];
let nextId = 1;

mock.module("@/lib/db", {
  namedExports: {
    db: {
      verificationToken: {
        create: async ({ data }: { data: Omit<FakeToken, "id"> }) => {
          const row = { id: `tok_${nextId++}`, ...data };
          tokens.push(row);
          return row;
        },
        findUnique: async ({ where }: { where: { tokenHash: string } }) =>
          tokens.find((t) => t.tokenHash === where.tokenHash) ?? null,
        delete: async ({ where }: { where: { id: string } }) => {
          const before = tokens.length;
          tokens = tokens.filter((t) => t.id !== where.id);
          if (tokens.length === before) throw new Error("introuvable");
          return { id: where.id };
        },
        deleteMany: async ({ where }: { where: { email: string } }) => {
          const before = tokens.length;
          tokens = tokens.filter((t) => t.email !== where.email);
          return { count: before - tokens.length };
        },
      },
    },
  },
});

// Import differe (comme dans les autres suites) : le transpileur de tests
// ne gere pas le `await` de premier niveau.
type Policy = typeof import("@/lib/auth-policy");
type Verification = typeof import("@/lib/verification");

let decideGoogleSignIn: Policy["decideGoogleSignIn"];
let canSignInWithPassword: Policy["canSignInWithPassword"];
let emailVerificationRequired: Policy["emailVerificationRequired"];
let createVerificationToken: Verification["createVerificationToken"];
let consumeVerificationToken: Verification["consumeVerificationToken"];

before(async () => {
  const policy = await import("@/lib/auth-policy");
  decideGoogleSignIn = policy.decideGoogleSignIn;
  canSignInWithPassword = policy.canSignInWithPassword;
  emailVerificationRequired = policy.emailVerificationRequired;
  const verification = await import("@/lib/verification");
  createVerificationToken = verification.createVerificationToken;
  consumeVerificationToken = verification.consumeVerificationToken;
});

beforeEach(() => {
  tokens = [];
  delete process.env.EMAIL_VERIFICATION_REQUIRED;
});

const VERIFIED = new Date("2026-01-01T00:00:00Z");
const HASH = "$2a$10$peu.importe";

/* ============ 1. Liaison Google — le coeur de la correction ============== */

test("adresse inconnue + Google verifie -> creation", () => {
  assert.deepEqual(decideGoogleSignIn(null, true), { kind: "create" });
});

test("ATTAQUE : compte a mot de passe NON confirme -> REFUS de liaison", () => {
  assert.deepEqual(
    decideGoogleSignIn({ passwordHash: HASH, emailVerifiedBy: null }, true),
    { kind: "refuse", reason: "ACCOUNT_UNVERIFIED" },
  );
});

test("compte a mot de passe CONFIRME par lien -> liaison autorisee", () => {
  assert.deepEqual(
    decideGoogleSignIn({ passwordHash: HASH, emailVerifiedBy: "LINK" }, true),
    { kind: "link" },
  );
});

test("compte Google existant (sans mot de passe) -> reutilise, aucun doublon", () => {
  for (const emailVerifiedBy of ["GOOGLE", null]) {
    assert.deepEqual(
      decideGoogleSignIn({ passwordHash: null, emailVerifiedBy }, true),
      { kind: "link" },
    );
  }
});

test("Google ne garantit PAS l'adresse -> refus, meme sans compte existant", () => {
  assert.deepEqual(decideGoogleSignIn(null, false), {
    kind: "refuse",
    reason: "GOOGLE_EMAIL_UNVERIFIED",
  });
});

/* ================= 2. Connexion par mot de passe ========================= */

test("verification exigee + e-mail confirme -> connexion autorisee", () => {
  assert.equal(
    canSignInWithPassword({ verificationRequired: true, emailVerified: VERIFIED }),
    true,
  );
});

test("verification exigee + e-mail NON confirme -> connexion refusee", () => {
  assert.equal(
    canSignInWithPassword({ verificationRequired: true, emailVerified: null }),
    false,
  );
});

test("verification NON exigee -> comptes existants non verifies preserves", () => {
  // Regression : activer la contrainte ne doit pas verrouiller retroactivement
  // les comptes crees avant, tant que le drapeau n'est pas mis.
  assert.equal(
    canSignInWithPassword({ verificationRequired: false, emailVerified: null }),
    true,
  );
});

test("le drapeau n'est actif que sur la chaine exacte \"true\"", () => {
  assert.equal(emailVerificationRequired(), false);
  process.env.EMAIL_VERIFICATION_REQUIRED = "TRUE";
  assert.equal(emailVerificationRequired(), false, "casse differente = inactif");
  process.env.EMAIL_VERIFICATION_REQUIRED = "1";
  assert.equal(emailVerificationRequired(), false, "\"1\" = inactif");
  process.env.EMAIL_VERIFICATION_REQUIRED = "true";
  assert.equal(emailVerificationRequired(), true);
});

/* ================ 3. Cycle de vie des jetons ============================ */

test("jeton valide -> renvoie l'adresse", async () => {
  const token = await createVerificationToken("a@example.test");
  assert.equal(await consumeVerificationToken(token), "a@example.test");
});

test("jeton jamais stocke en clair (seule l'empreinte SHA-256 est en base)", async () => {
  const token = await createVerificationToken("a@example.test");
  assert.equal(tokens.length, 1);
  assert.notEqual(tokens[0].tokenHash, token);
  assert.equal(
    tokens[0].tokenHash,
    createHash("sha256").update(token).digest("hex"),
  );
  assert.equal(
    JSON.stringify(tokens).includes(token),
    false,
    "la valeur en clair ne doit apparaitre nulle part en base",
  );
});

test("jeton cryptographiquement aleatoire et non devinable", async () => {
  const a = await createVerificationToken("a@example.test");
  const b = await createVerificationToken("b@example.test");
  assert.equal(a.length, 64, "32 octets en hexadecimal");
  assert.match(a, /^[0-9a-f]{64}$/);
  assert.notEqual(a, b);
});

test("jeton porte une expiration (24 h)", async () => {
  const before = Date.now();
  await createVerificationToken("a@example.test");
  const ttl = tokens[0].expiresAt.getTime() - before;
  assert.ok(ttl > 23 * 3600_000 && ttl <= 24 * 3600_000 + 1000, `ttl=${ttl}`);
});

test("jeton EXPIRE -> refus", async () => {
  const token = await createVerificationToken("a@example.test");
  tokens[0].expiresAt = new Date(Date.now() - 1000);
  assert.equal(await consumeVerificationToken(token), null);
});

test("jeton expire -> supprime malgre le refus (pas de reessai possible)", async () => {
  const token = await createVerificationToken("a@example.test");
  tokens[0].expiresAt = new Date(Date.now() - 1000);
  await consumeVerificationToken(token);
  assert.equal(tokens.length, 0);
});

test("jeton INVALIDE -> refus, aucune suppression collaterale", async () => {
  await createVerificationToken("a@example.test");
  assert.equal(await consumeVerificationToken("f".repeat(64)), null);
  assert.equal(tokens.length, 1, "le jeton legitime reste intact");
});

test("USAGE UNIQUE : la deuxieme utilisation du meme jeton est refusee", async () => {
  const token = await createVerificationToken("a@example.test");
  assert.equal(await consumeVerificationToken(token), "a@example.test");
  assert.equal(await consumeVerificationToken(token), null);
  assert.equal(tokens.length, 0);
});

test("RENVOI : le nouveau jeton invalide l'ancien", async () => {
  const first = await createVerificationToken("a@example.test");
  const second = await createVerificationToken("a@example.test");
  assert.equal(tokens.length, 1, "un seul jeton actif par adresse");
  assert.equal(await consumeVerificationToken(first), null, "ancien invalide");
  assert.equal(await consumeVerificationToken(second), "a@example.test");
});

test("un renvoi pour une AUTRE adresse ne touche pas au jeton existant", async () => {
  const mine = await createVerificationToken("a@example.test");
  await createVerificationToken("b@example.test");
  assert.equal(await consumeVerificationToken(mine), "a@example.test");
});
