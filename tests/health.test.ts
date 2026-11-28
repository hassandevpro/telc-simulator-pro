/** /api/health : état fidèle, et rien de sensible pour un visiteur. */
import assert from "node:assert/strict";
import test, { mock } from "node:test";

const database = { mode: "ok" as "ok" | "down" };
mock.module("@/lib/db", {
  namedExports: {
    db: {
      $queryRaw: async () => {
        if (database.mode === "down") {
          throw new Error("connexion refusée postgresql://user:MOTDEPASSE@hote/base");
        }
        return [1];
      },
    },
  },
});

const SECRET = "secret-de-test-cron";

// Import différé : le faux client de base doit être en place avant.
const requiredSettings = async () => (await import("@/lib/health")).REQUIRED_SETTINGS;

async function call(env: Record<string, string>, bearer?: string) {
  const REQUIRED_SETTINGS = await requiredSettings();
  const before = { ...process.env };
  for (const name of [...REQUIRED_SETTINGS, "NEXT_PUBLIC_SUPABASE_SERVICE_ROLE_KEY"]) {
    delete process.env[name];
  }
  Object.assign(process.env, env);
  try {
    const { GET } = await import("@/app/api/health/route");
    const response = await GET(
      new Request("http://test/api/health", {
        headers: bearer ? { authorization: `Bearer ${bearer}` } : {},
      }),
    );
    const text = await response.text();
    return { response, text, body: JSON.parse(text) };
  } finally {
    process.env = before;
  }
}

const complete = async (): Promise<Record<string, string>> =>
  Object.fromEntries(
    (await requiredSettings()).map((name) => [name, name === "CRON_SECRET" ? SECRET : `valeur-${name}`]),
  );

test("tout en ordre : 200, sans cache, aucune valeur ni nom", async () => {
  database.mode = "ok";
  const { response, text, body } = await call(await complete());
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("cache-control"), "no-store");
  assert.deepEqual(body, { status: "ok", checks: { database: "ok", config: "ok" } });
  assert.ok(!text.includes("valeur-"));
});

test("réglage manquant : 503 ; son nom n'est donné qu'avec le secret", async () => {
  database.mode = "ok";
  const env = await complete();
  delete env.RESEND_API_KEY;

  const anonymous = await call(env);
  assert.equal(anonymous.response.status, 503);
  assert.equal(anonymous.body.checks.config, "incomplete");
  assert.ok(!anonymous.text.includes("RESEND_API_KEY"));

  const wrong = await call(env, "mauvais-secret");
  assert.equal(wrong.body.settings, undefined);

  const trusted = await call(env, SECRET);
  assert.deepEqual(trusted.body.settings, { missing: ["RESEND_API_KEY"], forbidden: [] });
  assert.ok(!trusted.text.includes("valeur-") && !trusted.text.includes(SECRET));
});

test("clé de service exposée au navigateur : signalée", async () => {
  database.mode = "ok";
  const { response } = await call({ ...(await complete()), NEXT_PUBLIC_SUPABASE_SERVICE_ROLE_KEY: "x" });
  assert.equal(response.status, 503);
});

test("base injoignable : 503, sans détail de connexion ni dans la réponse ni au journal", async () => {
  database.mode = "down";
  const logged: string[] = [];
  const spy = mock.method(console, "error", (...args: unknown[]) => void logged.push(args.join(" ")));
  try {
    const { response, text, body } = await call(await complete(), SECRET);
    assert.equal(response.status, 503);
    assert.equal(body.checks.database, "error");
    assert.ok(!text.includes("MOTDEPASSE"));
    assert.ok(!logged.join(" ").includes("MOTDEPASSE"));
  } finally {
    spy.mock.restore();
  }
});
