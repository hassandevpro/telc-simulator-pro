/** Limiteur partagé : contrat Upstash et repli. Upstash est SIMULÉ. */
import assert from "node:assert/strict";
import test, { beforeEach } from "node:test";
import { enforceRateLimit } from "@/lib/rate-limit-shared";
import { resetRateLimits } from "@/lib/rate-limit";

const sent: { url: string; commands: string[][]; authorization: string }[] = [];
let reply: () => Response;
globalThis.fetch = (async (url: unknown, init: RequestInit) => {
  sent.push({
    url: String(url),
    commands: JSON.parse(String(init.body)),
    authorization: String((init.headers as Record<string, string>).Authorization),
  });
  return reply();
}) as typeof fetch;

const count = (n: number, ttl = 30_000) => () =>
  Response.json([{ result: "OK" }, { result: n }, { result: ttl }]);

beforeEach(() => {
  resetRateLimits();
  sent.length = 0;
  process.env.UPSTASH_REDIS_REST_URL = "https://upstash.test/";
  process.env.UPSTASH_REDIS_REST_TOKEN = "jeton-de-test";
});

test("sous la limite : autorisé ; au-delà : refusé avec le délai restant", async () => {
  reply = count(3);
  assert.equal((await enforceRateLimit("k", 3, 60_000)).allowed, true);
  reply = count(4, 12_000);
  assert.deepEqual(await enforceRateLimit("k", 3, 60_000), { allowed: false, retryAfterSeconds: 12 });
});

test("la clé est hachée et la fenêtre n'est posée qu'une fois (NX)", async () => {
  reply = count(1);
  await enforceRateLimit("login:email:quelquun@exemple.cm", 10, 60_000);
  const [call] = sent;
  assert.equal(call.url, "https://upstash.test/pipeline");
  assert.equal(call.authorization, "Bearer jeton-de-test");
  assert.ok(!JSON.stringify(call.commands).includes("quelquun"), "aucune adresse en clair");
  assert.deepEqual(call.commands.map((c) => c[0]), ["SET", "INCR", "PTTL"]);
  assert.equal(call.commands[0].at(-1), "NX");
});

for (const [name, failing] of [
  ["Upstash en erreur", () => new Response("x", { status: 500 })],
  ["réponse inattendue", () => Response.json([])],
] as const) {
  test(`${name} : repli en mémoire, qui limite toujours`, async () => {
    reply = failing;
    const results = [];
    for (let i = 0; i < 3; i += 1) results.push((await enforceRateLimit("p", 2, 60_000)).allowed);
    assert.deepEqual(results, [true, true, false]);
  });
}

test("sans variables Upstash : aucun appel réseau", async () => {
  delete process.env.UPSTASH_REDIS_REST_URL;
  delete process.env.UPSTASH_REDIS_REST_TOKEN;
  assert.equal((await enforceRateLimit("m", 1, 60_000)).allowed, true);
  assert.equal((await enforceRateLimit("m", 1, 60_000)).allowed, false);
  assert.equal(sent.length, 0);
});
