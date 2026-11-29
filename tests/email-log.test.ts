/** Sans Resend, aucun lien à jeton ne doit finir dans des journaux de production. */
import assert from "node:assert/strict";
import test, { afterEach } from "node:test";
import { sendPasswordResetEmail, sendVerificationEmail } from "@/lib/email";

delete process.env.RESEND_API_KEY;
const env = process.env as Record<string, string | undefined>;
const initial = env.NODE_ENV;
afterEach(() => {
  env.NODE_ENV = initial;
});

async function captured(run: () => Promise<void>): Promise<string> {
  const lines: string[] = [];
  const { log, warn } = console;
  console.log = console.warn = (...args: unknown[]) => void lines.push(args.join(" "));
  try {
    await run();
  } finally {
    console.log = log;
    console.warn = warn;
  }
  return lines.join("\n");
}

test("en production : le non-envoi est signalé, sans lien ni adresse", async () => {
  env.NODE_ENV = "production";
  for (const send of [sendPasswordResetEmail, sendVerificationEmail]) {
    const output = await captured(() => send("a@test.local", "https://x.test/y#token=JETON"));
    assert.match(output, /RESEND_API_KEY manquante/);
    assert.ok(!output.includes("JETON"));
    assert.ok(!output.includes("a@test.local"));
  }
});

test("hors production : le lien reste visible pour les essais locaux", async () => {
  env.NODE_ENV = "development";
  const output = await captured(() =>
    sendPasswordResetEmail("a@test.local", "https://x.test/y#token=JETON"),
  );
  assert.ok(output.includes("JETON"));
});
