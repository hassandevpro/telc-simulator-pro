/**
 * Paywall par packs (PostgreSQL réel, vraies routes ; seule l'identité est
 * simulée). Couvre commandes, validation, remboursement, expiration, webhook.
 */
import { test, before, beforeEach, after, mock } from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import {
  DAY,
  createPaidExam,
  createUser,
  givePack,
  integrationSkip,
  jsonRequest,
  resetDatabase,
  selectTestDatabase,
} from "./helpers/pg";
import { PACKS } from "@/config/packs";

selectTestDatabase();

const auth = { userId: null as string | null };
mock.module("@/lib/auth", {
  namedExports: { auth: async () => (auth.userId ? { user: { id: auth.userId } } : null) },
});

type Handler = (request: Request, ctx?: unknown) => Promise<Response>;
let db: typeof import("@/lib/db").db;
let sessions: Handler;
let sessionGet: Handler;
let orders: Handler;
let proof: Handler;
let adminGet: Handler;
let adminPost: Handler;
let webhook: Handler;

before(async () => {
  if (integrationSkip) return;
  db = (await import("@/lib/db")).db;
  sessions = (await import("@/app/api/sessions/route")).POST;
  sessionGet = (await import("@/app/api/sessions/[sessionId]/route")).GET as Handler;
  orders = (await import("@/app/api/orders/route")).POST;
  proof = (await import("@/app/api/orders/[reference]/proof/route")).POST as Handler;
  const admin = await import("@/app/api/admin/orders/route");
  adminGet = admin.GET;
  adminPost = admin.POST;
  webhook = (await import("@/app/api/payments/webhook/route")).POST;
});

after(async () => {
  if (!integrationSkip) await db.$disconnect();
});

beforeEach(async () => {
  if (integrationSkip) return;
  await resetDatabase(db);
  await createPaidExam(db, "exam-b2");
  await createPaidExam(db, "exam-b1");
  await db.exam.update({ where: { id: "exam-b1" }, data: { level: "B1" } });
  await createUser(db, { id: "client", plan: "FREE", planExpiresAt: null });
  await createUser(db, { id: "admin", plan: "FREE", planExpiresAt: null, role: "SUPER_ADMIN" });
  auth.userId = null;
});

const run = (name: string, fn: () => Promise<void>) =>
  test(name, { skip: integrationSkip }, fn);

const as = (userId: string | null) => {
  auth.userId = userId;
};
const openSession = (sessionId: string, examId: string) =>
  sessions(
    jsonRequest("/api/sessions", "POST", {
      sessionId,
      examId,
      status: "AUDIO_CHECK",
      startedAt: null,
    }),
  );
const buy = async (packId = "essentiel_b2") => {
  const response = await orders(jsonRequest("/api/orders", "POST", { packId }));
  return { status: response.status, ...((await response.json()) as { reference?: string }) };
};
const sendProof = (reference: string, transactionId: string) =>
  proof(
    jsonRequest("/p", "POST", { phone: "699123456", transactionId }),
    { params: Promise.resolve({ reference }) },
  );
const decide = (orderId: string, action: string) =>
  adminPost(jsonRequest("/api/admin/orders", "POST", { orderId, action }));
const orderBy = (reference: string) => db.order.findUniqueOrThrow({ where: { reference } });
const level = async (userId: string, name: string) =>
  (await (await import("@/lib/entitlements")).hasLevelAccess(userId, name));

run("la table Pack concorde avec config/packs.ts", async () => {
  const rows = await db.pack.findMany({ orderBy: { id: "asc" } });
  const expected = PACKS.map((p) => ({
    id: p.id,
    name: p.name,
    level: p.level,
    tier: p.tier,
    priceXaf: p.priceXaf,
    durationDays: p.durationDays,
    active: p.onSale,
  })).sort((a, b) => a.id.localeCompare(b.id));
  assert.deepEqual(rows, expected);
});

run("1. visiteur : aucun examen, aucun contenu, aucune commande", async () => {
  as(null);
  assert.equal((await openSession("s1", "exam-b2")).status, 401);
  assert.equal(
    (await sessionGet(jsonRequest("/s", "GET"), { params: Promise.resolve({ sessionId: "s1" }) })).status,
    401,
  );
  assert.equal((await buy()).status, 401);
});

run("2. compte sans pack : création de session refusée (403), crédits sans effet", async () => {
  await db.user.update({ where: { id: "client" }, data: { credits: 50, plan: "PREMIUM" } });
  as("client");
  const response = await openSession("s1", "exam-b2");
  assert.equal(response.status, 403);
  assert.equal(((await response.json()) as { code: string }).code, "PACK_REQUIRED");
  assert.equal(await db.examSession.count(), 0);
});

run("3. commande puis validation admin : B2 s'ouvre, B1 reste fermé, une seule fois", async () => {
  as("client");
  const { reference } = await buy();
  assert.equal((await sendProof(reference!, "mp240101.1234.a1")).status, 200);
  const order = await orderBy(reference!);
  assert.equal(order.status, "pending", "la preuve n'active rien");
  assert.equal(order.amountXaf, 7500, "montant fixé par le serveur");
  assert.equal(await level("client", "B2"), false);

  as("admin");
  const all = await Promise.all([1, 2, 3].map(() => decide(order.id, "validate")));
  assert.deepEqual(all.map((r) => r.status), [200, 200, 200]);
  assert.equal(await db.entitlement.count(), 1);
  const ent = await db.entitlement.findFirstOrThrow();
  assert.equal(Math.round((ent.expiresAt.getTime() - ent.startsAt.getTime()) / DAY), 30);
  assert.equal((await orderBy(reference!)).validatedBy, "admin");

  as("client");
  assert.equal(await level("client", "B2"), true);
  assert.equal(await level("client", "B1"), false);
  assert.equal((await openSession("s-b2", "exam-b2")).status, 200);
  assert.equal((await openSession("s-b1", "exam-b1")).status, 403);
});

run("renouveler en avance ajoute la durée sans rien faire perdre", async () => {
  await givePack(db, "client", { expiresAt: new Date(Date.now() + 10 * DAY) });
  as("client");
  const { reference } = await buy();
  as("admin");
  await decide((await orderBy(reference!)).id, "validate");
  const last = await db.entitlement.findFirstOrThrow({ orderBy: { expiresAt: "desc" } });
  assert.equal(Math.round((last.expiresAt.getTime() - Date.now()) / DAY), 40);
});

run("4. pack expiré : plus de nouvel examen, l'ancien résultat reste lisible", async () => {
  await givePack(db, "client");
  as("client");
  assert.equal((await openSession("s1", "exam-b2")).status, 200);
  await db.entitlement.updateMany({
    data: { startsAt: new Date(Date.now() - 40 * DAY), expiresAt: new Date(Date.now() - DAY) },
  });
  assert.equal((await openSession("s2", "exam-b2")).status, 403);
  const old = await sessionGet(jsonRequest("/s", "GET"), {
    params: Promise.resolve({ sessionId: "s1" }),
  });
  assert.equal(old.status, 200);
  const state = await (await import("@/lib/entitlements")).getAccessState("client");
  assert.deepEqual(state.levels, []);
  assert.equal(state.hasHistory, true);
});

run("5. remboursement : accès coupé, plus de revalidation", async () => {
  as("client");
  const { reference } = await buy();
  const { id } = await orderBy(reference!);
  as("admin");
  await decide(id, "validate");
  assert.equal(await level("client", "B2"), true);
  assert.equal((await decide(id, "refund")).status, 200);
  assert.equal(await level("client", "B2"), false);
  assert.equal((await decide(id, "validate")).status, 409);
  as("client");
  assert.equal((await openSession("s1", "exam-b2")).status, 403);
});

run("6. un candidat ne peut ni valider, ni lister, ni se créer un droit", async () => {
  as("client");
  const { reference } = await buy();
  const { id } = await orderBy(reference!);
  for (const action of ["validate", "reject", "refund"]) {
    assert.equal((await decide(id, action)).status, 403, action);
  }
  assert.equal((await adminGet(jsonRequest("/api/admin/orders", "GET"))).status, 403);
  // Même en contournant la route : la fonction SQL refuse un non-admin.
  await assert.rejects(
    db.$queryRaw`SELECT validate_order(${id}, ${"client"})`,
    /NOT_ADMIN/,
  );
  await assert.rejects(db.$executeRaw`SELECT refund_order(${id}, ${"client"})`, /NOT_ADMIN/);
  assert.equal(await db.entitlement.count(), 0);
});

run("preuve : commande d'autrui et ID de transaction réutilisé refusés", async () => {
  await createUser(db, { id: "autre", plan: "FREE", planExpiresAt: null });
  as("client");
  const mine = (await buy()).reference!;
  assert.equal((await sendProof(mine, "TX-ABC-123")).status, 200);
  as("autre");
  assert.equal((await sendProof(mine, "TX-ZZZ-999")).status, 404);
  const other = (await buy()).reference!;
  assert.equal((await sendProof(other, "tx-abc-123")).status, 409);
});

run("pack hors vente (B1) ou inconnu : aucune commande", async () => {
  as("client");
  assert.equal((await buy("essentiel_b1")).status, 400);
  assert.equal((await buy("gratuit")).status, 400);
  assert.equal(await db.order.count(), 0);
});

run("webhook : fermé sans secret, signé, montant vérifié, idempotent", async () => {
  as("client");
  const { reference } = await buy();
  const send = (body: object, secret = "s3cret") => {
    const raw = JSON.stringify(body);
    return webhook(
      new Request("http://localhost/api/payments/webhook", {
        method: "POST",
        headers: { "x-signature": createHmac("sha256", secret).update(raw).digest("hex") },
        body: raw,
      }),
    );
  };
  const good = { reference, transactionId: "agg-0001", amountXaf: 7500, status: "paid" };
  delete process.env.PAYMENT_WEBHOOK_SECRET;
  assert.equal((await send(good)).status, 503);
  process.env.PAYMENT_WEBHOOK_SECRET = "s3cret";
  try {
    assert.equal((await send(good, "faux")).status, 401);
    assert.equal((await send({ ...good, amountXaf: 100 })).status, 422);
    assert.equal(await db.entitlement.count(), 0);
    const replies = await Promise.all([send(good), send(good), send(good)]);
    assert.deepEqual(replies.map((r) => r.status), [200, 200, 200]);
    assert.equal(await db.entitlement.count(), 1);
  } finally {
    delete process.env.PAYMENT_WEBHOOK_SECRET;
  }
});

run("paiement CamerPay d'un pack : activation une seule fois, sans crédit ni plan", async () => {
  as("client");
  const order = await db.order.create({
    data: { reference: "PS-CMP001", userId: "client", packId: "reussite_b2", amountXaf: 15000, paymentMethod: "camerpay" },
  });
  await db.payment.create({
    data: { userId: "client", provider: "CAMERPAY", providerRef: "cmp_1", plan: "PREMIUM", orderId: order.id, amount: 15000, currency: "XAF" },
  });
  const { activatePlanByRef } = await import("@/lib/billing");
  await Promise.all([1, 2, 3, 4].map(() => activatePlanByRef("cmp_1")));
  assert.equal(await db.entitlement.count(), 1);
  const user = await db.user.findUniqueOrThrow({ where: { id: "client" } });
  assert.deepEqual([user.plan, user.credits], ["FREE", 0]);
});
