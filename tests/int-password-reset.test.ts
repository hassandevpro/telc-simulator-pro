/**
 * Réinitialisation du mot de passe sur PostgreSQL réel. Aucun e-mail réel.
 * Voir tests/helpers/pg.ts pour l'activation (TEST_DATABASE_URL).
 */
import { test, before, beforeEach, after, mock } from "node:test";
import assert from "node:assert/strict";
import bcrypt from "bcryptjs";
import {
  createUser,
  integrationSkip,
  resetDatabase,
  selectTestDatabase,
} from "./helpers/pg";

selectTestDatabase();
delete process.env.UPSTASH_REDIS_REST_URL;
delete process.env.KV_REST_API_URL;
delete process.env.APP_URL;

const resetLinks: { to: string; url: string }[] = [];
const verifyLinks: string[] = [];
mock.module("@/lib/email", {
  namedExports: {
    sendPasswordResetEmail: async (to: string, url: string) => {
      resetLinks.push({ to, url });
    },
    sendVerificationEmail: async (_to: string, url: string) => {
      verifyLinks.push(url);
    },
  },
});

type Handler = (request: Request) => Promise<Response>;
let db: typeof import("@/lib/db").db;
let forgot: Handler;
let reset: Handler;
let verify: Handler;
let verification: typeof import("@/lib/verification");
let resetRateLimits: () => void;

before(async () => {
  if (integrationSkip) return;
  db = (await import("@/lib/db")).db;
  forgot = (await import("@/app/api/auth/password/forgot/route")).POST;
  reset = (await import("@/app/api/auth/password/reset/route")).POST;
  verify = (await import("@/app/api/auth/verify/route")).GET;
  verification = await import("@/lib/verification");
  resetRateLimits = (await import("@/lib/rate-limit")).resetRateLimits;
});

after(async () => {
  if (!integrationSkip) await db.$disconnect();
});

beforeEach(async () => {
  if (integrationSkip) return;
  await resetDatabase(db);
  resetRateLimits();
  resetLinks.length = 0;
  verifyLinks.length = 0;
});

const post = (path: string, body: unknown, ip = "203.0.113.9") =>
  new Request(`http://localhost${path}`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-forwarded-for": ip },
    body: JSON.stringify(body),
  });
const ask = (email: string, ip?: string) =>
  forgot(post("/api/auth/password/forgot", { email }, ip));
const apply = (token: string, password: string) =>
  reset(post("/api/auth/password/reset", { token, password }));
const tokenOf = (url: string) => url.split("#token=")[1];
const account = () => db.user.findUniqueOrThrow({ where: { id: "u1" } });

test("réponse identique que le compte existe ou non ; un seul e-mail part", { skip: integrationSkip }, async () => {
  await createUser(db, { id: "u1" });
  const known = await ask("u1@test.local");
  const unknown = await ask("personne@test.local");
  assert.equal(known.status, unknown.status);
  assert.deepEqual(await known.json(), await unknown.json());
  assert.deepEqual(resetLinks.map((l) => l.to), ["u1@test.local"]);
});

test("le jeton est dans le fragment, et seule son empreinte est stockée", { skip: integrationSkip }, async () => {
  await createUser(db, { id: "u1" });
  await ask("U1@Test.Local");
  const url = new URL(resetLinks[0].url);
  assert.equal(url.pathname, "/reset-password");
  assert.equal(url.search, "");
  const token = tokenOf(resetLinks[0].url);
  const rows = await db.verificationToken.findMany();
  assert.equal(rows.length, 1);
  assert.ok(!JSON.stringify(rows).includes(token));
});

test("nouveau mot de passe posé, adresse prouvée, lien à usage unique", { skip: integrationSkip }, async () => {
  await createUser(db, { id: "u1" });
  await ask("u1@test.local");
  const token = tokenOf(resetLinks[0].url);
  assert.equal((await apply(token, "nouveau-secret-1")).status, 200);
  const user = await account();
  assert.ok(await bcrypt.compare("nouveau-secret-1", user.passwordHash!));
  assert.equal(user.emailVerifiedBy, "LINK");
  assert.equal((await apply(token, "autre-secret-22")).status, 400);
  assert.ok(await bcrypt.compare("nouveau-secret-1", (await account()).passwordHash!));
});

test("deux utilisations SIMULTANÉES du même lien : une seule aboutit", { skip: integrationSkip }, async () => {
  await createUser(db, { id: "u1" });
  await ask("u1@test.local");
  const token = tokenOf(resetLinks[0].url);
  const statuses = await Promise.all([apply(token, "premier-secret-1"), apply(token, "second-secret-22")]);
  assert.deepEqual(statuses.map((r) => r.status).sort(), [200, 400]);
});

test("lien expiré refusé ; un nouveau lien remplace l'ancien", { skip: integrationSkip }, async () => {
  await createUser(db, { id: "u1" });
  await ask("u1@test.local");
  await db.verificationToken.updateMany({ data: { expiresAt: new Date(Date.now() - 1000) } });
  assert.equal((await apply(tokenOf(resetLinks[0].url), "nouveau-secret-1")).status, 400);
  await ask("u1@test.local");
  await ask("u1@test.local");
  assert.equal((await apply(tokenOf(resetLinks[1].url), "nouveau-secret-1")).status, 400);
  assert.equal((await apply(tokenOf(resetLinks[2].url), "nouveau-secret-1")).status, 200);
});

test("les jetons de vérification et de réinitialisation ne sont PAS interchangeables", { skip: integrationSkip }, async () => {
  await createUser(db, { id: "u1" });
  const verificationToken = await verification.createVerificationToken("u1@test.local");
  await ask("u1@test.local");
  const resetToken = tokenOf(resetLinks[0].url);
  assert.equal(await db.verificationToken.count(), 2, "l'un n'efface pas l'autre");
  assert.equal((await apply(verificationToken, "nouveau-secret-1")).status, 400);
  const response = await verify(new Request(`http://localhost/api/auth/verify?token=${resetToken}`));
  assert.match(response.headers.get("location") ?? "", /verify=invalid/);
  assert.equal((await account()).emailVerifiedBy, null);
  assert.equal((await apply(resetToken, "nouveau-secret-1")).status, 200);
});

test("mot de passe trop court ou jeton mal formé : refus", { skip: integrationSkip }, async () => {
  await createUser(db, { id: "u1" });
  await ask("u1@test.local");
  const token = tokenOf(resetLinks[0].url);
  assert.equal((await apply(token, "court")).status, 400);
  assert.equal((await apply("pas-un-jeton", "nouveau-secret-1")).status, 400);
  assert.equal((await apply(token, "nouveau-secret-1")).status, 200, "le refus ne consomme pas le lien");
});

test("3 e-mails au plus par adresse et par heure, sans changer la réponse", { skip: integrationSkip }, async () => {
  await createUser(db, { id: "u1" });
  const bodies = [];
  for (let i = 0; i < 5; i += 1) bodies.push(await (await ask("u1@test.local", `198.51.100.${i}`)).json());
  assert.equal(resetLinks.length, 3);
  assert.equal(new Set(bodies.map((b) => JSON.stringify(b))).size, 1);
});

test("APP_URL, si définie, fixe l'adresse du lien", { skip: integrationSkip }, async () => {
  await createUser(db, { id: "u1" });
  process.env.APP_URL = "https://exemple.cm/";
  await ask("u1@test.local");
  delete process.env.APP_URL;
  assert.ok(resetLinks[0].url.startsWith("https://exemple.cm/reset-password#token="));
});
