import "server-only";
import { db } from "@/lib/db";
import { DEMO_B2_CONTENT } from "@/lib/demo-b2-content";
import { DEMO_IMPORT_TITLE } from "@/lib/exam-content";

export function daysAgo(days: number): Date {
  return new Date(Date.now() - days * 86_400_000);
}

/**
 * Parcours des comptes CRÉÉS pendant la période (hors administrateurs) :
 * chaque étape compte des COMPTES, quel que soit leur nombre d'essais. Les
 * visites et l'ouverture de la page de paiement ne sont pas mesurées.
 */
export async function purchaseFunnel(since: Date) {
  const cohort = { createdAt: { gte: since }, role: { not: "SUPER_ADMIN" as const } };
  const [signups, demo, initiated, paid, payments, manualGrants] = await Promise.all([
    db.user.count({ where: cohort }),
    db.user.count({
      where: {
        ...cohort,
        sessions: {
          some: {
            startedAt: { not: null },
            OR: [{ examId: DEMO_B2_CONTENT.examId }, { exam: { title: DEMO_IMPORT_TITLE } }],
          },
        },
      },
    }),
    db.user.count({ where: { ...cohort, payments: { some: {} } } }),
    db.user.count({ where: { ...cohort, payments: { some: { status: "SUCCESS" } } } }),
    // Tous les paiements LANCÉS pendant la période, anciens comptes compris.
    db.payment.groupBy({
      by: ["status", "currency"],
      where: { createdAt: { gte: since } },
      _count: { _all: true },
      _sum: { amount: true },
    }),
    db.accessAdjustment.count({ where: { direction: "GRANT", createdAt: { gte: since } } }),
  ]);
  return {
    steps: { signups, demo, initiated, paid },
    payments: payments.map((row) => ({
      status: row.status as string,
      currency: row.currency,
      count: row._count._all,
      amount: row._sum.amount ?? 0,
    })),
    manualGrants,
  };
}
