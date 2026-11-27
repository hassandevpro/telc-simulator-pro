/**
 * Vue administrateur des paiements (PostgreSQL réel) : liste, recherche, et
 * ajustements manuels d'accès (lib/admin-access.ts).
 * Voir tests/helpers/pg.ts pour l'activation (TEST_DATABASE_URL).
 */
import { test, before, beforeEach, after, mock } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import {
  DAY,
  createUser,
  integrationSkip,
  jsonRequest,
  resetDatabase,
  selectTestDatabase,
} from "./helpers/pg";

selectTestDatabase();

const auth = { id: null as string | null };
mock.module("@/lib/auth", {
  namedExports: { auth: async () => (auth.id ? { user: { id: auth.id } } : null) },
});

let db: typeof import("@/lib/db").db;
let adjust: typeof import("@/lib/admin-access").adjustAccess;
let listRoute: (request: Request) => Promise<Response>;
let adjustRoute: (request: Request) => Promise<Response>;
let quoteRoute: (request: Request) => Promise<Response>;

before(async () => {
  if (integrationSkip) return;
  db = (await import("@/lib/db")).db;
  adjust = (await import("@/lib/admin-access")).adjustAccess;
  listRoute = (await import("@/app/api/admin/payments/route")).GET;
  adjustRoute = (await import("@/app/api/admin/payments/adjust/route")).POST;
  quoteRoute = (await import("@/app/api/center/quote/route")).GET;
});
beforeEach(async () => {
  if (integrationSkip) return;
  await resetDatabase(db);
  auth.id = null;
  await createUser(db, { id: "admin", role: "SUPER_ADMIN" });
});
after(async () => {
  if (!integrationSkip) await db.$disconnect();
});

const run = (name: string, fn: () => Promise<void>) => test(name, { skip: integrationSkip }, fn);

async function pay(
  userId: string,
  providerRef: string,
  options: { plan?: "STUDENT" | "PREMIUM" | "CENTER"; status?: "PENDING" | "SUCCESS" | "FAILED"; seats?: number } = {},
) {
  await db.payment.create({
    data: {
      userId,
      provider: "CAMERPAY",
      providerRef,
      plan: options.plan ?? "STUDENT",
      status: options.status ?? "SUCCESS",
      seats: options.seats ?? null,
      amount: 6500,
      currency: "XAF",
    },
  });
}

const input = (over: Partial<Parameters<typeof adjust>[0]> = {}) => ({
  paymentRef: "ref-1",
  adminId: "admin",
  requestId: randomUUID(),
  direction: "EXTEND" as const,
  days: 10,
  credits: 0,
  reason: "geste commercial",
  ...over,
});
const account = (id: string) => db.user.findUniqueOrThrow({ where: { id } });
const near = (actual: Date | null, expected: number) =>
  assert.ok(actual && Math.abs(actual.getTime() - expected) < 60_000, `${actual?.toISOString()}`);

run("prolongation : accès en cours allongé, crédits ajoutés, trace avant/après", async () => {
  const end = Date.now() + 5 * DAY;
  await createUser(db, { id: "a", plan: "PREMIUM", planExpiresAt: new Date(end), credits: 3 });
  await pay("a", "ref-1"); // paiement Student : le Premium en cours n'est pas rétrogradé
  const result = await adjust(input({ credits: 2 }));
  assert.ok(result.ok);
  const user = await account("a");
  assert.equal(user.plan, "PREMIUM");
  near(user.planExpiresAt, end + 10 * DAY);
  assert.equal(user.credits, 5);
  const entry = await db.accessAdjustment.findFirstOrThrow();
  assert.equal(entry.days, 10);
  assert.equal(entry.credits, 2);
  near(entry.planExpiresBefore, end);
  assert.equal((await db.payment.findFirstOrThrow()).status, "SUCCESS");
});

run("accès expiré : la prolongation repart de maintenant avec l'offre payée", async () => {
  await createUser(db, { id: "a", plan: "FREE", planExpiresAt: null });
  await pay("a", "ref-1");
  assert.ok((await adjust(input({ days: 7 }))).ok);
  const user = await account("a");
  assert.equal(user.plan, "STUDENT");
  near(user.planExpiresAt, Date.now() + 7 * DAY);
});

run("un paiement en attente ou échoué ne peut RIEN activer", async () => {
  await createUser(db, { id: "a", plan: "FREE", planExpiresAt: null });
  await pay("a", "ref-1", { status: "PENDING" });
  await pay("a", "ref-2", { status: "FAILED" });
  for (const paymentRef of ["ref-1", "ref-2"]) {
    const result = await adjust(input({ paymentRef, credits: 15 }));
    assert.ok(!result.ok && result.code === "PAYMENT_NOT_CONFIRMED");
  }
  const user = await account("a");
  assert.deepEqual([user.plan, user.credits], ["FREE", 0]);
  assert.equal(await db.accessAdjustment.count(), 0);
});

run("retrait : jours retirés, FREE à épuisement, crédits jamais négatifs", async () => {
  const end = Date.now() + 40 * DAY;
  await createUser(db, { id: "a", planExpiresAt: new Date(end), credits: 4 });
  await pay("a", "ref-1");
  assert.ok((await adjust(input({ direction: "REVOKE", days: 30 }))).ok);
  near((await account("a")).planExpiresAt, end - 30 * DAY);
  const last = await adjust(input({ direction: "REVOKE", days: 3650, credits: 15 }));
  assert.ok(last.ok);
  assert.deepEqual([last.days, last.credits], [10, 4]);
  const user = await account("a");
  assert.deepEqual([user.plan, user.planExpiresAt, user.credits], ["FREE", null, 0]);
  const again = await adjust(input({ direction: "REVOKE", days: 1 }));
  assert.ok(!again.ok && again.code === "NO_ACTIVE_ACCESS");
});

run("le même envoi, même simultané, ne s'applique qu'une fois", async () => {
  const end = Date.now() + 5 * DAY;
  await createUser(db, { id: "a", planExpiresAt: new Date(end), credits: 0 });
  await pay("a", "ref-1");
  const same = input({ credits: 5 });
  const results = await Promise.all([adjust(same), adjust(same), adjust(same)]);
  assert.equal(results.filter((r) => r.ok).length, 1);
  for (const r of results) if (!r.ok) assert.equal(r.code, "ALREADY_APPLIED");
  assert.equal((await account("a")).credits, 5);
  near((await account("a")).planExpiresAt, end + 10 * DAY);
});

run("deux ajustements différents simultanés s'additionnent", async () => {
  const end = Date.now() + 5 * DAY;
  await createUser(db, { id: "a", planExpiresAt: new Date(end) });
  await pay("a", "ref-1");
  const results = await Promise.all([adjust(input()), adjust(input())]);
  assert.ok(results.every((r) => r.ok));
  near((await account("a")).planExpiresAt, end + 20 * DAY);
});

run("accès sans échéance : durée intouchable, rien de modifié", async () => {
  await createUser(db, { id: "a", plan: "PREMIUM", planExpiresAt: null, credits: 8 });
  await pay("a", "ref-1");
  for (const direction of ["EXTEND", "REVOKE"] as const) {
    const result = await adjust(input({ direction, credits: 2 }));
    assert.ok(!result.ok && result.code === "OPEN_ENDED");
  }
  const user = await account("a");
  assert.deepEqual([user.plan, user.planExpiresAt, user.credits], ["PREMIUM", null, 8]);
  assert.equal(await db.accessAdjustment.count(), 0);
});

run("motif, bornes et ajustement vide refusés", async () => {
  await createUser(db, { id: "a" });
  await pay("a", "ref-1");
  for (const bad of [{ reason: " " }, { days: -1 }, { days: 1.5 }, { days: 4000 }, { days: 0 }]) {
    assert.equal((await adjust(input(bad))).ok, false, JSON.stringify(bad));
  }
  assert.equal(await db.accessAdjustment.count(), 0);
});

async function centerWithGrant(options: { startsAt?: number; expiresAt?: number; credited?: boolean } = {}) {
  const expiresAt = new Date(options.expiresAt ?? Date.now() + 20 * DAY);
  await createUser(db, { id: "boss", plan: "CENTER", role: "CENTER_ADMIN", planExpiresAt: expiresAt, credits: 100 });
  await db.center.create({ data: { id: "c1", name: "C", ownerId: "boss", inviteCode: "inv-c1" } });
  await pay("boss", "ref-1", { plan: "CENTER", seats: 5 });
  await db.centerSeatGrant.create({
    data: {
      centerId: "c1",
      seats: 5,
      paymentRef: "ref-1",
      startsAt: new Date(options.startsAt ?? Date.now() - 10 * DAY),
      expiresAt,
      credits: 75,
      creditedAt: options.credited === false ? null : new Date(),
    },
  });
  return expiresAt.getTime();
}
const grant = () => db.centerSeatGrant.findUniqueOrThrow({ where: { paymentRef: "ref-1" } });

run("centre : la prolongation allonge les places et le plan du propriétaire", async () => {
  const end = await centerWithGrant();
  assert.ok((await adjust(input())).ok);
  near((await grant()).expiresAt, end + 10 * DAY);
  near((await account("boss")).planExpiresAt, end + 10 * DAY);
});

run("centre : le retrait total ferme les places et repasse le propriétaire en FREE", async () => {
  await centerWithGrant();
  const result = await adjust(input({ direction: "REVOKE", days: 3650, credits: 75 }));
  assert.ok(result.ok);
  near((await grant()).expiresAt, Date.now());
  const boss = await account("boss");
  assert.deepEqual([boss.plan, boss.planExpiresAt, boss.credits], ["FREE", null, 25]);
});

run("centre : renouvellement en attente, la période précédente ne peut pas être prolongée", async () => {
  const end = await centerWithGrant();
  await db.centerSeatGrant.create({
    data: { centerId: "c1", seats: 5, startsAt: new Date(end), expiresAt: new Date(end + 30 * DAY) },
  });
  const result = await adjust(input());
  assert.ok(!result.ok && result.code === "RENEWAL_QUEUED");
});

run("centre : retirer un renouvellement non commencé annule aussi ses crédits à venir", async () => {
  const startsAt = Date.now() + 5 * DAY;
  await centerWithGrant({ startsAt, expiresAt: startsAt + 30 * DAY, credited: false });
  const result = await adjust(input({ direction: "REVOKE", days: 3650, credits: 75 }));
  assert.ok(result.ok && result.credits === 75);
  const updated = await grant();
  assert.equal(updated.credits, 0);
  near(updated.expiresAt, startsAt);
  assert.equal((await account("boss")).credits, 100, "le solde déjà versé n'est pas débité");
});

run("API : filtre par statut, recherche par référence ou e-mail, lecture seule", async () => {
  await createUser(db, { id: "alice" });
  await createUser(db, { id: "bruno" });
  await pay("alice", "cmp_AAA");
  await pay("bruno", "cmp_BBB", { status: "PENDING" });
  auth.id = "admin";
  const list = async (query: string) => {
    const response = await listRoute(jsonRequest(`/api/admin/payments${query}`, "GET"));
    assert.equal(response.status, 200);
    return (await response.json()) as { total: number; payments: { providerRef: string; state: string; user: Record<string, unknown> }[] };
  };
  assert.equal((await list("")).total, 2);
  assert.deepEqual((await list("?status=PENDING")).payments.map((p) => p.providerRef), ["cmp_BBB"]);
  assert.deepEqual((await list("?q=cmp_aaa")).payments.map((p) => p.providerRef), ["cmp_AAA"]);
  assert.deepEqual((await list("?q=BRUNO@")).payments.map((p) => p.providerRef), ["cmp_BBB"]);
  assert.equal((await list("?status=SUCCESS&q=bruno")).total, 0);
  assert.ok(!("passwordHash" in (await list("")).payments[0].user));
  assert.equal((await listRoute(jsonRequest("/api/admin/payments?status=PAID", "GET"))).status, 400);
  assert.equal(await db.payment.count({ where: { status: "PENDING" } }), 1);
});

run("API : un candidat ne peut ni lister ni ajuster ; l'admin ajuste et c'est journalisé", async () => {
  await createUser(db, { id: "a", credits: 1 });
  await pay("a", "ref-1");
  const body = { paymentRef: "ref-1", requestId: randomUUID(), direction: "EXTEND", days: 0, credits: 2, reason: "panne" };
  auth.id = "a";
  assert.equal((await listRoute(jsonRequest("/api/admin/payments", "GET"))).status, 403);
  assert.equal((await adjustRoute(jsonRequest("/api/admin/payments/adjust", "POST", body))).status, 403);
  assert.equal((await account("a")).credits, 1);
  auth.id = "admin";
  assert.equal((await adjustRoute(jsonRequest("/api/admin/payments/adjust", "POST", body))).status, 200);
  assert.equal((await adjustRoute(jsonRequest("/api/admin/payments/adjust", "POST", body))).status, 409);
  assert.equal((await account("a")).credits, 3);
  assert.equal((await db.accessAdjustment.findFirstOrThrow()).adminId, "admin");
});

run("devis Centre : moyens secondaires seulement s'ils sont configurés, numéro du compte", async () => {
  await createUser(db, { id: "a" });
  await db.user.update({ where: { id: "a" }, data: { phone: "699000000" } });
  const saved = [process.env.STRIPE_SECRET_KEY, process.env.FLW_SECRET_KEY];
  delete process.env.STRIPE_SECRET_KEY;
  delete process.env.FLW_SECRET_KEY;
  try {
    const quote = async () =>
      (await (await quoteRoute(jsonRequest("/api/center/quote?seats=3", "GET"))).json()) as {
        providers: { stripe: boolean; flutterwave: boolean };
        payerPhone: string;
      };
    assert.equal((await quote()).payerPhone, "", "anonyme : aucun numéro");
    auth.id = "a";
    const mine = await quote();
    assert.equal(mine.payerPhone, "699000000");
    assert.deepEqual(mine.providers, { stripe: false, flutterwave: false });
  } finally {
    if (saved[0]) process.env.STRIPE_SECRET_KEY = saved[0];
    if (saved[1]) process.env.FLW_SECRET_KEY = saved[1];
  }
});
