/** Relances J-3 / J-0 : bonnes personnes, un seul e-mail, réessai après échec. */
import assert from "node:assert/strict";
import test, { after, beforeEach, mock } from "node:test";
import { DAY, createUser, integrationSkip, resetDatabase, selectTestDatabase } from "./helpers/pg";

selectTestDatabase();

const mailbox = { sent: [] as { to: string; endsOn: string; renewUrl: string }[], failing: false };
mock.module("@/lib/email", {
  namedExports: {
    sendRenewalReminderEmail: async (to: string, data: { endsOn: string; renewUrl: string }) => {
      if (mailbox.failing) throw new Error("panne d'envoi");
      mailbox.sent.push({ to, ...data });
    },
  },
});

const load = async () => ({
  db: (await import("@/lib/db")).db,
  ...(await import("@/lib/renewal-reminders")),
  route: (await import("@/app/api/cron/renewal-reminders/route")).GET,
});

const HOUR = DAY / 24;
const now = new Date();
const inHours = (hours: number) => new Date(now.getTime() + hours * HOUR);

beforeEach(async () => {
  if (integrationSkip) return;
  await resetDatabase((await load()).db);
  mailbox.sent = [];
  mailbox.failing = false;
});
after(async () => {
  if (!integrationSkip) await (await load()).db.$disconnect();
});

test("seuls les accès payants qui se terminent dans les 3 jours sont relancés", { skip: integrationSkip }, async () => {
  const { db, sendRenewalReminders } = await load();
  await createUser(db, { id: "aujourdhui", planExpiresAt: inHours(5) });
  await createUser(db, { id: "bientot", planExpiresAt: inHours(60) });
  await createUser(db, { id: "plus-tard", planExpiresAt: inHours(24 * 5) });
  await createUser(db, { id: "expire", planExpiresAt: inHours(-2) });
  await createUser(db, { id: "gratuit", plan: "FREE", planExpiresAt: inHours(5) });
  await createUser(db, { id: "sans-fin", planExpiresAt: null });

  const counts = await sendRenewalReminders(now);
  assert.equal(counts.sent, 2);
  assert.deepEqual(mailbox.sent.map((m) => m.to).sort(), ["aujourdhui@test.local", "bientot@test.local"]);
  assert.ok(mailbox.sent.every((m) => m.renewUrl.endsWith("/pricing")));
  const kinds = await db.renewalReminder.findMany({ orderBy: { userId: "asc" }, select: { userId: true, kind: true } });
  assert.deepEqual(kinds, [{ userId: "aujourdhui", kind: "J0" }, { userId: "bientot", kind: "J3" }]);
});

test("J-3 puis J-0 : un e-mail de chaque, jamais de doublon, même en passages simultanés", { skip: integrationSkip }, async () => {
  const { db, sendRenewalReminders } = await load();
  await createUser(db, { id: "c1", planExpiresAt: inHours(60) });

  await Promise.all([sendRenewalReminders(now), sendRenewalReminders(now), sendRenewalReminders(now)]);
  assert.equal(mailbox.sent.length, 1);
  await sendRenewalReminders(now);
  assert.equal(mailbox.sent.length, 1);

  const lastDay = inHours(48);
  await sendRenewalReminders(lastDay);
  await sendRenewalReminders(lastDay);
  assert.equal(mailbox.sent.length, 2);
});

test("après renouvellement, la nouvelle échéance sera relancée à son tour", { skip: integrationSkip }, async () => {
  const { db, sendRenewalReminders } = await load();
  await createUser(db, { id: "c1", planExpiresAt: inHours(5) });
  await sendRenewalReminders(now);
  await db.user.update({ where: { id: "c1" }, data: { planExpiresAt: inHours(24 * 30) } });
  assert.equal((await sendRenewalReminders(now)).sent, 0);
  assert.equal((await sendRenewalReminders(inHours(24 * 30 - 5))).sent, 1);
});

test("un envoi qui échoue n'est pas marqué envoyé et sera retenté", { skip: integrationSkip }, async () => {
  const { db, sendRenewalReminders } = await load();
  await createUser(db, { id: "c1", planExpiresAt: inHours(5) });
  mailbox.failing = true;
  assert.equal((await sendRenewalReminders(now)).errors, 1);
  assert.equal(await db.renewalReminder.count(), 0);
  mailbox.failing = false;
  assert.equal((await sendRenewalReminders(now)).sent, 1);
});

test("route : refus sans secret ; sans clé d'e-mail, rien n'est marqué", { skip: integrationSkip }, async () => {
  const { db, route } = await load();
  await createUser(db, { id: "c1", planExpiresAt: inHours(5) });
  const before = { secret: process.env.CRON_SECRET, key: process.env.RESEND_API_KEY };
  process.env.CRON_SECRET = "secret-de-test";
  delete process.env.RESEND_API_KEY;
  try {
    const url = "http://test/api/cron/renewal-reminders";
    assert.equal((await route(new Request(url))).status, 401);
    const response = await route(new Request(url, { headers: { authorization: "Bearer secret-de-test" } }));
    assert.equal(response.status, 503);
    assert.equal(await db.renewalReminder.count(), 0);
    assert.equal(mailbox.sent.length, 0);
  } finally {
    if (before.secret === undefined) delete process.env.CRON_SECRET;
    else process.env.CRON_SECRET = before.secret;
    if (before.key !== undefined) process.env.RESEND_API_KEY = before.key;
  }
});
