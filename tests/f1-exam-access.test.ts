/**
 * F1 — Protection des examens (lib/exam-access.ts) : pack actif sur le niveau
 * de l'examen, sinon rien. La base et NextAuth sont des doubles : ces tests
 * portent sur la LOGIQUE DE DÉCISION (le SQL réel est testé dans int-packs).
 */
import { test, before, mock } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const state = {
  authUserId: null as string | null,
  users: new Map<string, { role: string }>(),
  /** « utilisateur:niveau » disposant d'un pack actif. */
  packs: new Set<string>(),
  sessions: new Map<string, unknown>(),
};

const exams = new Map([
  ["exam-b2", { level: "B2", isPublished: true }],
  ["exam-b1", { level: "B1", isPublished: true }],
  ["exam-brouillon", { level: "B2", isPublished: false }],
]);

mock.module("@/lib/auth", {
  namedExports: {
    auth: async () => (state.authUserId ? { user: { id: state.authUserId } } : null),
  },
});

mock.module("@/lib/db", {
  namedExports: {
    db: {
      user: {
        findUnique: async ({ where }: { where: { id: string } }) =>
          state.users.get(where.id) ?? null,
      },
      exam: {
        findUnique: async ({ where }: { where: { id: string } }) => exams.get(where.id) ?? null,
      },
      examSession: {
        findUnique: async ({ where }: { where: { id: string } }) =>
          state.sessions.get(where.id) ?? null,
      },
      $queryRaw: async (_sql: TemplateStringsArray, userId: string, level: string) => [
        { ok: state.packs.has(`${userId}:${level}`) },
      ],
    },
  },
});

let mod: typeof import("@/lib/exam-access");
before(async () => {
  mod = await import("@/lib/exam-access");
});

function reset(userId = "u1", role = "STUDENT") {
  state.authUserId = userId;
  state.users.clear();
  state.users.set(userId, { role });
  state.packs.clear();
  state.sessions.clear();
}

function setSession(
  userId: string,
  examId: string,
  extra: { startedAt?: Date | null; status?: string } = {},
) {
  state.sessions.set("s1", {
    userId,
    examId,
    startedAt:
      extra.startedAt === undefined ? new Date(Date.now() - 3 * 3_600_000) : extra.startedAt,
    status: extra.status ?? "SCORED",
    exam: { level: exams.get(examId)?.level ?? "B2" },
  });
}

test("anonyme : aucun accès à une session, même existante", async () => {
  reset();
  state.authUserId = null;
  setSession("u1", "exam-b2");
  assert.equal(await mod.requireSessionExamAccess("s1"), null);
});

test("session d'un AUTRE utilisateur : refus, même avec un pack", async () => {
  reset("attaquant");
  state.packs.add("attaquant:B2");
  setSession("victime", "exam-b2");
  assert.equal(await mod.requireSessionExamAccess("s1"), null);
});

test("sans pack : refus, y compris la démo", async () => {
  reset();
  assert.equal(await mod.hasExamAccess("u1", "exam-b2"), false);
  assert.equal(await mod.hasExamAccess("u1", "demo-b2"), false);
  setSession("u1", "exam-b2");
  assert.deepEqual(await mod.requireSessionExamAccess("s1"), { kind: "no-pack" });
  await assert.rejects(() => mod.requireSessionExam("s1"), /NEXT_REDIRECT/);
});

test("pack B2 : ouvre le B2, jamais le B1 ni un brouillon", async () => {
  reset();
  state.packs.add("u1:B2");
  assert.equal(await mod.hasExamAccess("u1", "exam-b2"), true);
  assert.equal(await mod.hasExamAccess("u1", "exam-b1"), false);
  assert.equal(await mod.hasExamAccess("u1", "exam-brouillon"), false);
});

test("SUPER_ADMIN : accès à tout, brouillons compris", async () => {
  reset("admin", "SUPER_ADMIN");
  assert.equal(await mod.hasExamAccess("admin", "exam-brouillon"), true);
});

test("session non démarrée : aucun contenu servi", async () => {
  reset();
  state.packs.add("u1:B2");
  setSession("u1", "exam-b2", { startedAt: null, status: "AUDIO_CHECK" });
  assert.deepEqual(await mod.requireSessionExamAccess("s1"), { kind: "not-started" });
});

test("épreuve EN COURS : maintenue même si le pack expire pendant le passage", async () => {
  reset();
  setSession("u1", "exam-b2", { startedAt: new Date(Date.now() - 60_000), status: "IN_PROGRESS" });
  assert.deepEqual(await mod.requireSessionExam("s1"), { userId: "u1", examId: "exam-b2" });
});

test("échéance serveur dépassée : plus d'exception, pack exigé", async () => {
  reset();
  setSession("u1", "exam-b2", { status: "IN_PROGRESS" });
  assert.deepEqual(await mod.requireSessionExamAccess("s1"), { kind: "no-pack" });
});

test("régression : exam-content n'expose plus de résolution par cookie", () => {
  const source = readFileSync("src/lib/exam-content.ts", "utf8");
  assert.ok(!/export async function resolveSessionExamId/.test(source));
  assert.ok(!/from "next\/headers"/.test(source));
});
