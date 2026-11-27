import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/admin-guard";
import { db } from "@/lib/db";
import { paymentViewState } from "@/lib/payments/payment-state";
import type { Prisma } from "@/generated/prisma/client";

const PAGE_SIZE = 25;

const querySchema = z.object({
  status: z.enum(["PENDING", "SUCCESS", "FAILED"]).optional(),
  q: z.string().trim().max(200).optional(),
  page: z.coerce.number().int().min(1).max(10_000).default(1),
});

/**
 * Paiements, pour le support : filtre par statut, recherche par référence
 * (la nôtre ou celle du prestataire) ou par e-mail. LECTURE SEULE.
 */
export async function GET(request: Request) {
  if (!(await requireAdmin())) {
    return NextResponse.json({ error: "Zugriff verweigert." }, { status: 403 });
  }
  const params = new URL(request.url).searchParams;
  const parsed = querySchema.safeParse({
    status: params.get("status") || undefined,
    q: params.get("q") || undefined,
    page: params.get("page") || undefined,
  });
  if (!parsed.success) {
    return NextResponse.json({ error: "Recherche invalide." }, { status: 400 });
  }
  const { status, q, page } = parsed.data;

  const contains = q ? { contains: q, mode: "insensitive" as const } : null;
  const where: Prisma.PaymentWhereInput = {
    ...(status ? { status } : {}),
    ...(contains
      ? {
          OR: [
            { providerRef: contains },
            { providerTxId: contains },
            { user: { email: contains } },
          ],
        }
      : {}),
  };

  const [total, rows] = await Promise.all([
    db.payment.count({ where }),
    db.payment.findMany({
      where,
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      select: {
        providerRef: true,
        providerTxId: true,
        provider: true,
        plan: true,
        seats: true,
        amount: true,
        currency: true,
        status: true,
        createdAt: true,
        user: {
          select: { email: true, name: true, plan: true, planExpiresAt: true, credits: true },
        },
      },
    }),
  ]);

  const refs = rows.map((row) => row.providerRef);
  const [adjustments, grants] = await Promise.all([
    db.accessAdjustment.findMany({
      where: { paymentRef: { in: refs } },
      orderBy: { createdAt: "asc" },
      select: {
        paymentRef: true,
        direction: true,
        days: true,
        credits: true,
        reason: true,
        createdAt: true,
      },
    }),
    db.centerSeatGrant.findMany({
      where: { paymentRef: { in: refs } },
      select: { paymentRef: true, seats: true, startsAt: true, expiresAt: true },
    }),
  ]);

  return NextResponse.json({
    total,
    page,
    pageSize: PAGE_SIZE,
    payments: rows.map((row) => ({
      ...row,
      state: paymentViewState(row),
      seatPeriod: grants.find((grant) => grant.paymentRef === row.providerRef) ?? null,
      adjustments: adjustments.filter((item) => item.paymentRef === row.providerRef),
    })),
  });
}
