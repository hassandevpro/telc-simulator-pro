/** Accès manuel : toujours daté, crédité, journalisé, jamais appliqué deux fois. */
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test, { after, beforeEach } from "node:test";
import { DAY, createUser, integrationSkip, resetDatabase, selectTestDatabase } from "./helpers/pg";

selectTestDatabase();

const load = async () => ({
  db: (await import("@/lib/db")).db,
  ...(await import("@/lib/admin-access")),
});

beforeEach(async () => {
  if (!integrationSkip) await resetDatabase((await load()).db);
});
after(async () => {
  if (!integrationSkip) await (await load()).db.$disconnect();
});

type Change = { action: "grant"; plan: "STUDENT" | "PREMIUM"; days: number; credits: number } | { action: "remove" };
const request = (userId: string, change: Change, requestId: string = randomUUID()) => ({
  userId,
  adminId: "admin",
  requestId,
  reason: "paiement reçu hors du site",
  change,
});
const student = (days = 30, credits = 15): Change => ({ action: "grant", plan: "STUDENT", days, credits });
const near = (date: Date | null, expected: number) =>
  assert.ok(date && Math.abs(date.getTime() - expected) < 60_000, String(date));

test("compte gratuit ou expiré : accès daté à partir d'aujourd'hui, crédits ajoutés, journal", { skip: integrationSkip }, async () => {
  const { db, setManualAccess } = await load();
  await createUser(db, { id: "libre", plan: "FREE", planExpiresAt: null, credits: 2 });
  await createUser(db, { id: "fini", plan: "STUDENT", planExpiresAt: new Date(Date.now() - 5 * DAY), credits: 0 });
  for (const id of ["libre", "fini"]) {
    assert.equal((await setManualAccess(request(id, student()))).ok, true);
    const user = await db.user.findUniqueOrThrow({ where: { id } });
    assert.equal(user.plan, "STUDENT");
    near(user.planExpiresAt, Date.now() + 30 * DAY);
  }
  assert.equal((await db.user.findUniqueOrThrow({ where: { id: "libre" } })).credits, 17);
  const log = await db.accessAdjustment.findMany({ where: { userId: "libre" } });
  assert.equal(log.length, 1);
  assert.equal(log[0].direction, "GRANT");
  assert.equal(await db.payment.count(), 0);
});

test("accès en cours : prolongé ; envois répétés ou simultanés : un seul effet", { skip: integrationSkip }, async () => {
  const { db, setManualAccess } = await load();
  const end = Date.now() + 10 * DAY;
  await createUser(db, { id: "c1", plan: "STUDENT", planExpiresAt: new Date(end), credits: 1 });
  const same = request("c1", student(30, 15));
  const results = await Promise.all([setManualAccess(same), setManualAccess(same), setManualAccess(same)]);
  assert.equal(results.filter((r) => r.ok).length, 1);
  const user = await db.user.findUniqueOrThrow({ where: { id: "c1" } });
  near(user.planExpiresAt, end + 30 * DAY);
  assert.equal(user.credits, 16);
});

test("refus : sans durée, sans motif, rétrogradation, accès sans échéance", { skip: integrationSkip }, async () => {
  const { db, setManualAccess } = await load();
  await createUser(db, { id: "premium", plan: "PREMIUM", planExpiresAt: new Date(Date.now() + DAY) });
  await createUser(db, { id: "illimite", plan: "STUDENT", planExpiresAt: null });
  const code = async (input: ReturnType<typeof request>) => {
    const result = await setManualAccess(input);
    return result.ok ? "ok" : result.code;
  };
  assert.equal(await code(request("premium", student(0))), "INVALID_AMOUNT");
  assert.equal(await code({ ...request("premium", student()), reason: " " }), "REASON_REQUIRED");
  assert.equal(await code(request("premium", student())), "NO_DOWNGRADE");
  assert.equal(await code(request("illimite", student())), "OPEN_ENDED");
  assert.equal(await code(request("inconnu", student())), "NOT_FOUND");
  assert.equal(await db.accessAdjustment.count(), 0);
});

test("retrait : offre FREE, crédits conservés ; rien à retirer sur un compte gratuit", { skip: integrationSkip }, async () => {
  const { db, setManualAccess } = await load();
  await createUser(db, { id: "illimite", plan: "PREMIUM", planExpiresAt: null, credits: 7 });
  assert.equal((await setManualAccess(request("illimite", { action: "remove" }))).ok, true);
  const user = await db.user.findUniqueOrThrow({ where: { id: "illimite" } });
  assert.deepEqual([user.plan, user.planExpiresAt, user.credits], ["FREE", null, 7]);
  assert.equal((await setManualAccess(request("illimite", { action: "remove" }))).ok, false);
});
