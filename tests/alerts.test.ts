/** Alertes : une par type et par heure, rien de sensible, jamais bloquantes. */
import assert from "node:assert/strict";
import test, { mock } from "node:test";

const mailbox = { sent: [] as { to: string; subject: string; body: string }[], failing: false };
mock.module("@/lib/email", {
  namedExports: {
    sendOperatorAlertEmail: async (to: string, subject: string, lines: string[]) => {
      if (mailbox.failing) throw new Error("panne d'envoi");
      mailbox.sent.push({ to, subject, body: lines.join("\n") });
    },
  },
});

test("sans ALERT_EMAIL rien ne part ; avec, une seule alerte par type", async () => {
  const { alertPaymentProblem } = await import("@/lib/alerts");
  const before = { ...process.env };
  const warn = mock.method(console, "warn", () => {});
  try {
    delete process.env.ALERT_EMAIL;
    delete process.env.UPSTASH_REDIS_REST_URL;
    delete process.env.KV_REST_API_URL;
    process.env.RESEND_API_KEY = "cle-de-test";
    await alertPaymentProblem("activation-echec", "cmp_1");
    assert.equal(mailbox.sent.length, 0);

    process.env.ALERT_EMAIL = "exploitant@test.local";
    await alertPaymentProblem("activation-echec", "cmp_1");
    await alertPaymentProblem("activation-echec", "cmp_2");
    await alertPaymentProblem("webhook-facture-inconnue", "<a href=x>cmp_3</a>\n" + "z".repeat(500));
    assert.equal(mailbox.sent.length, 2);
    assert.equal(mailbox.sent[0].to, "exploitant@test.local");
    assert.ok(mailbox.sent[0].body.includes("cmp_1"));
    assert.ok(!/[<>]/.test(mailbox.sent[1].body));
    assert.ok(!mailbox.sent[1].body.includes("z".repeat(201)));

    mailbox.failing = true;
    const error = mock.method(console, "error", () => {});
    await assert.doesNotReject(alertPaymentProblem("webhook-format"));
    error.mock.restore();
  } finally {
    warn.mock.restore();
    process.env = before;
  }
});
