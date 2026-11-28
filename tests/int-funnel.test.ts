/** Parcours d'achat : des comptes comptés une fois, sur la bonne période. */
import assert from "node:assert/strict";
import test, { after } from "node:test";
import { DAY, createUser,integrationSkip, resetDatabase, selectTestDatabase } from "./helpers/pg";

selectTestDatabase();

after(async () => {
  if (!integrationSkip) await (await import("@/lib/db")).db.$disconnect();
});

test("étapes, période, administrateurs exclus et paiements groupés", { skip: integrationSkip }, async () => {
  const { db } = await import("@/lib/db");
  const { purchaseFunnel } = await import("@/lib/funnel");
  // Import dynamique : ce module ouvre la base au chargement.
  const { DEMO_IMPORT_TITLE } = await import("@/lib/exam-content");
  await resetDatabase(db);
  for (const id of ["inscrit", "essai", "acheteur"]) await createUser(db, { id, plan: "FREE" });
  await createUser(db, { id: "admin", role: "SUPER_ADMIN" });
  await createUser(db, { id: "ancien" });
  await db.user.update({ where: { id: "ancien" }, data: { createdAt: new Date(Date.now() - 60 * DAY) } });

  const demo = await db.exam.create({ data: { title: DEMO_IMPORT_TITLE, level: "B2", isPublished: true } });
  const paidExam = await db.exam.create({ data: { title: "Examen payant de test", level: "B2" } });
  const start = (userId: string, examId: string, startedAt: Date | null) =>
    db.examSession.create({ data: { userId, examId, startedAt } });
  await start("essai", demo.id, new Date());
  await start("essai", demo.id, new Date());
  await start("inscrit", demo.id, null); // jamais démarrée
  await start("inscrit", paidExam.id, new Date()); // pas la démo

  const pay = (userId: string, ref: string, status: "PENDING" | "SUCCESS" | "FAILED") =>
    db.payment.create({
      data: { userId, provider: "CAMERPAY", providerRef: ref, plan: "STUDENT", amount: 6500, currency: "XAF", status },
    });
  await pay("acheteur", "r1", "FAILED");
  await pay("acheteur", "r2", "SUCCESS");
  await pay("ancien", "r3", "SUCCESS");

  const result = await purchaseFunnel(new Date(Date.now() - 30 * DAY));
  assert.deepEqual(result.steps, { signups: 3, demo: 1, initiated: 1, paid: 1 });
  const success = result.payments.find((row) => row.status === "SUCCESS");
  assert.deepEqual([success?.count, success?.amount], [2, 13000]);
});
