/**
 * Règlement CamerPay sur PostgreSQL réel : échecs, réouverture, page de suivi
 * et réconciliation planifiée. Seules les réponses de CamerPay (fetch) et la
 * session sont simulées : base, billing, signature et routes sont les vrais.
 * Voir tests/helpers/pg.ts pour l'activation (TEST_DATABASE_URL).
 */
import { test, before, beforeEach, after, mock } from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import {
  createUser,
  integrationSkip,
  jsonRequest,
  resetDatabase,
  selectTestDatabase,
} from "./helpers/pg";

selectTestDatabase();

const SECRET = "secret-hmac-de-test";
process.env.CAMERPAY_WEBHOOK_SECRET = SECRET;
process.env.CAMERPAY_API_TOKEN = "token-de-test";
process.env.CAMERPAY_API_URL = "https://camerpay.test";
delete process.env.RESEND_API_KEY;

const auth = { id: null as string | null };
mock.module("@/lib/auth", {
  namedExports: {
    auth: async () => (auth.id ? { user: { id: auth.id, email: `${auth.id}@test.local` } } : null),
  },
});

/** État annoncé par CamerPay pour chaque uuid ; absent = CamerPay en erreur. */
const remote = new Map<string, { status: string; amount?: number; currency?: string }>();
let statusCalls = 0;
globalThis.fetch = (async (input: unknown) => {
  statusCalls += 1;
  const uuid = String(input).split("/api/payment/")[1]?.split("/")[0] ?? "";
  const state = remote.get(uuid);
  if (!state) return new Response("erreur", { status: 500 });
  return Response.json({
    success: true,
    transaction_uuid: uuid,
    status: state.status,
    amount: state.amount ?? 6500,
    currency: state.currency ?? "XAF",
  });
}) as typeof fetch;

type Handler = (request: Request) => Promise<Response>;
let db: typeof import("@/lib/db").db;
let settlement: typeof import("@/lib/payments/camerpay-settlement");
let webhook: Handler;
let statusRoute: Handler;
let cronRoute: Handler;

/** E-mails journalisés (RESEND_API_KEY absente) : un reçu = une ligne. */
const logs: string[] = [];
const realLog = console.log;

before(async () => {
  if (integrationSkip) return;
  db = (await import("@/lib/db")).db;
  settlement = await import("@/lib/payments/camerpay-settlement");
  webhook = (await import("@/app/api/payments/camerpay/webhook/route")).POST;
  statusRoute = (await import("@/app/api/payments/status/route")).GET;
  cronRoute = (await import("@/app/api/cron/reconcile-payments/route")).GET;
  console.log = (...args: unknown[]) => {
    logs.push(args.join(" "));
  };
});

after(async () => {
  console.log = realLog;
  if (!integrationSkip) await db.$disconnect();
});

beforeEach(async () => {
  if (integrationSkip) return;
  await resetDatabase(db);
  remote.clear();
  statusCalls = 0;
  logs.length = 0;
  auth.id = null;
  delete process.env.CRON_SECRET;
});

const receipts = () => logs.filter((line) => line.includes("Votre paiement est confirmé")).length;

async function seedPayment(ref: string, options: { ageMs?: number; uuid?: string | null; owner?: string } = {}) {
  const owner = options.owner ?? "u1";
  if (!(await db.user.findUnique({ where: { id: owner } }))) {
    await createUser(db, { id: owner, plan: "FREE", planExpiresAt: null, credits: 2 });
  }
  await db.payment.create({
    data: {
      userId: owner,
      provider: "CAMERPAY",
      providerRef: ref,
      providerTxId: options.uuid === undefined ? `uuid-${ref}` : options.uuid,
      plan: "STUDENT",
      amount: 6500,
      currency: "XAF",
      createdAt: new Date(Date.now() - (options.ageMs ?? 60_000)),
    },
  });
}

const statusOf = async (ref: string) =>
  (await db.payment.findUniqueOrThrow({ where: { providerRef: ref } })).status;
const credits = async (id = "u1") => (await db.user.findUniqueOrThrow({ where: { id } })).credits;

function signed(ref: string, status: string): Request {
  const fields = { uuid: `uuid-${ref}`, invoice_id: ref, status, amount: "6500" };
  const signature = createHmac("sha256", SECRET)
    .update(`${fields.uuid}|${fields.invoice_id}|${fields.status}|${fields.amount}`)
    .digest("hex");
  return new Request("http://localhost/api/payments/camerpay/webhook", {
    method: "POST",
    headers: {
      "content-type": "application/x-www-form-urlencoded",
      "x-camerpay-signature": signature,
    },
    body: new URLSearchParams(fields).toString(),
  });
}

for (const dead of ["failed", "cancelled"]) {
  test(`webhook « ${dead} » confirmé par CamerPay → FAILED, sans crédit`, { skip: integrationSkip }, async () => {
    await seedPayment("a");
    remote.set("uuid-a", { status: dead });
    const response = await webhook(signed("a", dead));
    assert.equal(response.status, 200);
    assert.equal(await statusOf("a"), "FAILED");
    assert.equal(await credits(), 2);
  });
}

test("webhook « failed » non confirmé par la relecture → reste PENDING", { skip: integrationSkip }, async () => {
  await seedPayment("a");
  remote.set("uuid-a", { status: "processing" });
  await webhook(signed("a", "failed"));
  assert.equal(await statusOf("a"), "PENDING");
});

test("webhook « failed » et CamerPay injoignable → 503 pour rejeu", { skip: integrationSkip }, async () => {
  await seedPayment("a");
  assert.equal((await webhook(signed("a", "failed"))).status, 503);
  assert.equal(await statusOf("a"), "PENDING");
});

test("un paiement SUCCESS ne redescend jamais en FAILED", { skip: integrationSkip }, async () => {
  await seedPayment("a");
  remote.set("uuid-a", { status: "completed" });
  await webhook(signed("a", "completed"));
  remote.set("uuid-a", { status: "failed" });
  await webhook(signed("a", "failed"));
  assert.equal(await statusOf("a"), "SUCCESS");
  assert.equal(await settlement.markCamerPayPaymentFailed("a"), false);
});

test("FAILED puis « completed » confirmé → accès ouvert UNE fois, un seul reçu", { skip: integrationSkip }, async () => {
  await seedPayment("a");
  remote.set("uuid-a", { status: "failed" });
  await webhook(signed("a", "failed"));
  remote.set("uuid-a", { status: "completed" });
  await Promise.all([webhook(signed("a", "completed")), webhook(signed("a", "completed"))]);
  await webhook(signed("a", "completed"));
  assert.equal(await statusOf("a"), "SUCCESS");
  assert.equal(await credits(), 17);
  assert.equal(receipts(), 1);
});

test("réconciliation et webhook simultanés → un seul octroi, un seul reçu", { skip: integrationSkip }, async () => {
  await seedPayment("a");
  remote.set("uuid-a", { status: "completed" });
  await Promise.all([
    settlement.reconcileCamerPayPayment("a"),
    webhook(signed("a", "completed")),
    settlement.reconcileCamerPayPayment("a"),
  ]);
  assert.equal(await credits(), 17);
  assert.equal(receipts(), 1);
});

for (const [name, state] of [
  ["montant inférieur", { status: "completed", amount: 100 }],
  ["mauvaise devise", { status: "completed", currency: "EUR" }],
  ["encore en cours", { status: "processing" }],
] as const) {
  test(`réconciliation : ${name} → aucune activation`, { skip: integrationSkip }, async () => {
    await seedPayment("a");
    remote.set("uuid-a", state);
    assert.equal(await settlement.reconcileCamerPayPayment("a"), "pending");
    assert.equal(await statusOf("a"), "PENDING");
    assert.equal(await credits(), 2);
  });
}

test("réconciliation sans uuid mémorisé → ignorée, CamerPay non interrogé", { skip: integrationSkip }, async () => {
  await seedPayment("a", { uuid: null });
  assert.equal(await settlement.reconcileCamerPayPayment("a"), "ignored");
  assert.equal(statusCalls, 0);
});

const askStatus = (ref: string) =>
  statusRoute(jsonRequest(`/api/payments/status?ref=${ref}`, "GET"));

test("page de suivi : anonyme 401, autre compte 404 sans interroger CamerPay", { skip: integrationSkip }, async () => {
  await seedPayment("a");
  await createUser(db, { id: "intrus" });
  remote.set("uuid-a", { status: "completed" });
  assert.equal((await askStatus("a")).status, 401);
  auth.id = "intrus";
  assert.equal((await askStatus("a")).status, 404);
  assert.equal((await askStatus("inconnue")).status, 404);
  assert.equal(statusCalls, 0);
  assert.equal(await statusOf("a"), "PENDING");
});

test("page de suivi : le propriétaire obtient l'activation si CamerPay la confirme", { skip: integrationSkip }, async () => {
  await seedPayment("suivi-ok");
  remote.set("uuid-suivi-ok", { status: "completed" });
  auth.id = "u1";
  const body = await (await askStatus("suivi-ok")).json();
  assert.equal(body.state, "success");
  assert.equal(body.credits, 15);
  assert.equal(await credits(), 17);
});

test("page de suivi : relectures espacées, et aucune juste après l'initiation", { skip: integrationSkip }, async () => {
  await seedPayment("trop-tot", { ageMs: 1_000 });
  await seedPayment("espace");
  remote.set("uuid-trop-tot", { status: "completed" });
  remote.set("uuid-espace", { status: "processing" });
  auth.id = "u1";
  assert.equal((await (await askStatus("trop-tot")).json()).state, "waiting");
  assert.equal(statusCalls, 0);
  await askStatus("espace");
  await askStatus("espace");
  assert.equal(statusCalls, 1);
});

const cron = (authorization?: string) =>
  cronRoute(
    new Request("http://localhost/api/cron/reconcile-payments", {
      headers: authorization ? { authorization } : {},
    }),
  );

test("tâche planifiée : refusée sans secret configuré ou avec un mauvais secret", { skip: integrationSkip }, async () => {
  assert.equal((await cron("Bearer undefined")).status, 401);
  process.env.CRON_SECRET = "bon-secret";
  assert.equal((await cron()).status, 401);
  assert.equal((await cron("Bearer mauvais")).status, 401);
  assert.equal(statusCalls, 0);
});

test("tâche planifiée : active, marque les échecs et ignore les paiements trop anciens", { skip: integrationSkip }, async () => {
  await seedPayment("paye");
  await seedPayment("rate");
  await seedPayment("vieux", { ageMs: 72 * 3_600_000 });
  remote.set("uuid-paye", { status: "completed" });
  remote.set("uuid-rate", { status: "cancelled" });
  remote.set("uuid-vieux", { status: "completed" });
  process.env.CRON_SECRET = "bon-secret";
  const body = await (await cron("Bearer bon-secret")).json();
  assert.equal(body.checked, 2);
  assert.equal(body.activated, 1);
  assert.equal(body.failed, 1);
  assert.equal(await statusOf("paye"), "SUCCESS");
  assert.equal(await statusOf("rate"), "FAILED");
  assert.equal(await statusOf("vieux"), "PENDING");
});

test("initiation : au plus 10 tentatives de paiement par compte et par quart d'heure", { skip: integrationSkip }, async () => {
  const initiate = (await import("@/app/api/payments/camerpay/route")).POST;
  await createUser(db, { id: "insistant" });
  auth.id = "insistant";
  // Plan invalide : le refus de débit doit tomber sans rien envoyer à CamerPay.
  const statuses: number[] = [];
  for (let index = 0; index < 11; index += 1) {
    statuses.push((await initiate(jsonRequest("/api/payments/camerpay", "POST", { plan: "X" }))).status);
  }
  assert.deepEqual(statuses, [...Array(10).fill(400), 429]);
  assert.equal(statusCalls, 0);
});
