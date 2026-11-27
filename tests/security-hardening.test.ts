/**
 * Durcissement : en-têtes de sécurité, garde de rôle sur TOUTE l'API
 * d'administration (y compris les routes futures), garde du seed.
 */
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { before, mock, test } from "node:test";
import { assertSeedTarget } from "../prisma/seed-guard";
import { contentSecurityPolicy, securityHeaders } from "@/config/security-headers";

/* ── Visiteur anonyme, puis candidat : la base ne doit rien servir ───── */
const state = { userId: null as string | null, touched: [] as string[] };

mock.module("@/lib/auth", {
  namedExports: {
    auth: async () => (state.userId ? { user: { id: state.userId, role: "SUPER_ADMIN" } } : null),
  },
});

// Seule lecture permise : le rôle EN BASE de l'appelant. Tout autre accès échoue.
const forbidden = (name: string): unknown =>
  new Proxy(
    {},
    {
      get: (_target, operation) => () => {
        state.touched.push(`${name}.${String(operation)}`);
        throw new Error("accès à la base avant autorisation");
      },
    },
  );
mock.module("@/lib/db", {
  namedExports: {
    db: new Proxy(
      {},
      {
        get: (_target, model) =>
          model === "user"
            ? { findUnique: async () => ({ id: "u1", role: "STUDENT" }) }
            : forbidden(String(model)),
      },
    ),
  },
});

function files(dir: string, name: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return files(full, name);
    return entry.name === name ? [full] : [];
  });
}

const METHODS = ["GET", "POST", "PUT", "PATCH", "DELETE"];
type Handler = (request: Request, context: unknown) => Promise<Response>;
const handlers: { label: string; run: Handler }[] = [];

before(async () => {
  for (const file of files("src/app/api/admin", "route.ts")) {
    const loaded = (await import(pathToFileURL(path.resolve(file)).href)) as Record<string, Handler>;
    for (const method of METHODS) {
      if (loaded[method]) handlers.push({ label: `${method} ${file}`, run: loaded[method] });
    }
  }
});

for (const [who, userId] of [
  ["un visiteur anonyme", null],
  ["un candidat dont le jeton prétend être administrateur", "u1"],
] as const) {
  test(`toute l'API d'administration répond 403 à ${who}`, async () => {
    assert.ok(handlers.length >= 19, `routes trouvées : ${handlers.length}`);
    state.userId = userId;
    for (const handler of handlers) {
      const response = await handler.run(
        new Request("http://localhost/api/admin"),
        { params: Promise.resolve({ examId: "e", sectionId: "lesen", partId: "teil-1", sessionId: "s", userId: "autre" }) },
      );
      assert.equal(response.status, 403, handler.label);
    }
    assert.deepEqual(state.touched, []);
  });
}

test("toute page d'administration qui lit la base vérifie elle-même le rôle", () => {
  for (const file of files("src/app/(admin)", "page.tsx")) {
    const source = readFileSync(file, "utf8");
    if (/@\/lib\/(db|billing|exam-content)/.test(source)) {
      assert.match(source, /await requireAdmin\(\)/, file);
    }
  }
});

test("en-têtes : nosniff, référent, encadrement interdit, permissions", () => {
  const headers = new Map(securityHeaders({}).map((h) => [h.key, h.value]));
  assert.equal(headers.get("X-Content-Type-Options"), "nosniff");
  assert.equal(headers.get("Referrer-Policy"), "strict-origin-when-cross-origin");
  assert.equal(headers.get("X-Frame-Options"), "DENY");
  assert.match(headers.get("Permissions-Policy")!, /microphone=\(\)/);
  assert.match(headers.get("Content-Security-Policy")!, /frame-ancestors 'none'/);
});

test("CSP : Supabase pour l'audio, eval et WebSocket seulement en développement", () => {
  const production = contentSecurityPolicy({ supabaseUrl: "https://audio.exemple.cm/x" });
  assert.match(production, /media-src [^;]*https:\/\/\*\.supabase\.co https:\/\/audio\.exemple\.cm/);
  assert.match(production, /connect-src [^;]*https:\/\/\*\.supabase\.co/);
  assert.ok(!production.includes("unsafe-eval") && !production.includes("ws:"));
  assert.match(contentSecurityPolicy({ dev: true }), /unsafe-eval/);
});

test("le seed refuse toute base qui n'est pas locale, sans afficher l'URL", () => {
  assert.doesNotThrow(() => assertSeedTarget("postgresql://u:p@127.0.0.1:5433/telc_dev"));
  assert.doesNotThrow(() => assertSeedTarget("postgresql://u:p@localhost/telc"));
  for (const url of [
    "postgresql://u:SECRET@db.abc.supabase.co:5432/postgres",
    "postgresql://u:SECRET@localhost.evil.test/x",
    "postgresql://u:SECRET@localhost/x?host=db.abc.supabase.co",
    "",
    undefined,
  ]) {
    assert.throws(
      () => assertSeedTarget(url),
      (error: Error) => /Seed refusé/.test(error.message) && !error.message.includes("SECRET"),
    );
  }
});
