import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { RECONCILE_WINDOW_HOURS } from "@/config/payments";
import { reconcileCamerPayPayment } from "@/lib/payments/camerpay-settlement";

/**
 * Réconciliation planifiée : relit chez CamerPay les paiements restés
 * PENDING (webhook perdu ou refusé). Protégée par CRON_SECRET, que Vercel
 * envoie en « Authorization: Bearer … ». Sans secret configuré, tout appel
 * est refusé.
 */
export const maxDuration = 60;

const BATCH = 40;
/** Arrêt avant la limite de durée de la fonction ; le reste attendra. */
const BUDGET_MS = 45_000;

function authorized(request: Request): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const provided = Buffer.from(request.headers.get("authorization") ?? "");
  const expected = Buffer.from(`Bearer ${secret}`);
  return provided.length === expected.length && timingSafeEqual(provided, expected);
}

export async function GET(request: Request) {
  if (!authorized(request)) {
    return NextResponse.json({ error: "Non autorisé." }, { status: 401 });
  }
  const started = Date.now();
  const pending = await db.payment.findMany({
    where: {
      provider: "CAMERPAY",
      status: "PENDING",
      providerTxId: { not: null },
      createdAt: { gt: new Date(started - RECONCILE_WINDOW_HOURS * 3_600_000) },
    },
    orderBy: { createdAt: "desc" },
    take: BATCH,
    select: { providerRef: true },
  });

  const counts = {
    checked: 0,
    activated: 0,
    failed: 0,
    pending: 0,
    unavailable: 0,
    ignored: 0,
    errors: 0,
  };
  for (const { providerRef } of pending) {
    if (Date.now() - started > BUDGET_MS) break;
    counts.checked += 1;
    try {
      counts[await reconcileCamerPayPayment(providerRef)] += 1;
    } catch (cause) {
      counts.errors += 1;
      console.error("[cron/reconcile-payments]", providerRef, cause);
    }
  }
  return NextResponse.json(counts);
}
