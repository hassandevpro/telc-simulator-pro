/**
 * Tests d'INTÉGRATION — base PostgreSQL réelle.
 *
 * Les tests à doubles de base (tests/*.test.ts sans préfixe `int-`) prouvent
 * la logique de décision ; ceux-ci prouvent ce que seul PostgreSQL garantit :
 * atomicité des UPDATE conditionnels, verrous de ligne, rollback des
 * transactions, sous requêtes RÉELLEMENT concurrentes.
 *
 * Activation : TEST_DATABASE_URL doit pointer vers une base JETABLE sur
 * laquelle `prisma migrate deploy` a été appliqué. Chaque test VIDE les
 * tables : n'utilisez jamais l'URL de production ni de staging.
 *
 *   createdb telc_test
 *   DATABASE_URL=$TEST_DATABASE_URL npx prisma migrate deploy
 *   TEST_DATABASE_URL=postgresql://…/telc_test npm test
 *
 * Sans TEST_DATABASE_URL, ces tests sont marqués SKIP (visible dans le
 * rapport), jamais comptés comme réussis.
 */
export const TEST_DATABASE_URL = process.env.TEST_DATABASE_URL ?? "";

export const integrationSkip: string | false = TEST_DATABASE_URL
  ? false
  : "TEST_DATABASE_URL absente — tests d'intégration PostgreSQL non exécutés";

/** À appeler AVANT tout import de @/lib/db (le client lit l'URL au chargement). */
export function selectTestDatabase(): void {
  if (!TEST_DATABASE_URL) return;
  if (/supabase\.co|pooler\.supabase|amazonaws\.com/i.test(TEST_DATABASE_URL)) {
    throw new Error("TEST_DATABASE_URL ressemble à une base hébergée : refus.");
  }
  // Un import statique qui atteint @/lib/db s'exécute avant cette fonction :
  // le client viserait alors DATABASE_URL, que les tests VIDERAIENT.
  if ((globalThis as { prisma?: unknown }).prisma) {
    throw new Error(
      "@/lib/db est déjà chargé : importez dynamiquement, après selectTestDatabase().",
    );
  }
  process.env.DATABASE_URL = TEST_DATABASE_URL;
}

type Db = typeof import("@/lib/db").db;

/** Vide toutes les tables applicatives (base de test uniquement). */
export async function resetDatabase(db: Db): Promise<void> {
  // Dernier verrou avant effacement : la base CONNECTÉE doit être celle de test.
  const expected = TEST_DATABASE_URL
    ? decodeURIComponent(new URL(TEST_DATABASE_URL).pathname.slice(1))
    : "";
  const [row] = await db.$queryRawUnsafe<{ name: string }[]>(
    "SELECT current_database()::text AS name",
  );
  if (!expected || row?.name !== expected) {
    throw new Error("Effacement refusé : la base connectée n'est pas la base de test.");
  }
  await db.$executeRawUnsafe(
    'TRUNCATE "Answer", "Result", "ExamSession", "Question", "ExamPart", "Exam", ' +
      '"Payment", "AccessAdjustment", "RenewalReminder", "CenterSeatGrant", "Center", "VerificationToken", "LessonProgress", "User" CASCADE',
  );
}

export const DAY = 86_400_000;

export interface SeedUser {
  id: string;
  credits?: number;
  plan?: "FREE" | "STUDENT" | "PREMIUM" | "CENTER";
  planExpiresAt?: Date | null;
  role?: "STUDENT" | "CENTER_ADMIN" | "SUPER_ADMIN";
  centerId?: string | null;
  centerJoinedAt?: Date | null;
  /** Pack B2 actif. Par défaut : oui pour un plan payant non expiré. */
  pack?: boolean;
}

/** Commande validée + droit d'accès, comme après une validation admin. */
export async function givePack(
  db: Db,
  userId: string,
  options: { level?: "B1" | "B2"; startsAt?: Date; expiresAt?: Date; revoked?: boolean } = {},
) {
  const level = options.level ?? "B2";
  const id = `${userId}-${level}-${Math.random().toString(36).slice(2, 8)}`;
  await db.order.create({
    data: {
      id,
      reference: `T-${id}`,
      userId,
      packId: `essentiel_${level.toLowerCase()}`,
      amountXaf: 7500,
      status: "paid",
      entitlement: {
        create: {
          userId,
          level,
          tier: "essentiel",
          startsAt: options.startsAt ?? new Date(Date.now() - 60_000),
          expiresAt: options.expiresAt ?? new Date(Date.now() + 10 * DAY),
          revoked: options.revoked ?? false,
        },
      },
    },
  });
  return id;
}

export async function createUser(db: Db, user: SeedUser) {
  const created = await db.user.create({
    data: {
      id: user.id,
      email: `${user.id}@test.local`,
      name: user.id,
      credits: user.credits ?? 0,
      plan: user.plan ?? "STUDENT",
      planExpiresAt:
        user.planExpiresAt === undefined
          ? new Date(Date.now() + 10 * DAY)
          : user.planExpiresAt,
      role: user.role ?? "STUDENT",
      centerId: user.centerId ?? null,
      centerJoinedAt: user.centerJoinedAt ?? null,
    },
  });
  const paying =
    (user.plan ?? "STUDENT") !== "FREE" &&
    (user.planExpiresAt === undefined ||
      user.planExpiresAt === null ||
      user.planExpiresAt.getTime() > Date.now());
  if (user.pack ?? paying) await givePack(db, user.id);
  return created;
}

/**
 * Examen PAYANT B2 minimal : Lesen Teil 1, deux items de 5 points dont les
 * clés sont des sentinelles (jamais renvoyées au client).
 */
export async function createPaidExam(db: Db, id = "exam-paid") {
  await db.exam.create({
    data: {
      id,
      title: `Modelltest ${id}`,
      level: "B2",
      isPublished: true,
      parts: {
        create: {
          sectionId: "lesen",
          partId: "teil-1",
          questions: {
            create: [
              { id: `${id}-q1`, position: 1, type: "TITLE_MATCHING", content: {}, answerKey: "KEY_SECRET_ALPHA", points: 5 },
              { id: `${id}-q2`, position: 2, type: "TITLE_MATCHING", content: {}, answerKey: "KEY_SECRET_BETA", points: 5 },
            ],
          },
        },
      },
    },
  });
  return { examId: id, q1: `${id}-q1`, q2: `${id}-q2` };
}

export function jsonRequest(url: string, method: string, body?: unknown): Request {
  return new Request(`http://localhost${url}`, {
    method,
    headers: { "content-type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}
