import "server-only";
import { db } from "@/lib/db";
import { LEVELS, type PackLevel } from "@/config/packs";
import type { Prisma } from "@/generated/prisma/client";

/**
 * DROITS D'ACCÈS — un pack validé ouvre les examens de SON niveau pendant sa
 * durée, sans limite de relance. Les plans et les crédits historiques ne
 * donnent plus aucun accès.
 */

const ALL_LEVELS: PackLevel[] = LEVELS.map((entry) => entry.level);

/** Entitlement actif au sens de has_active_entitlement (même règle en SQL). */
const activeAt = (now: Date) => ({
  revoked: false,
  startsAt: { lte: now },
  expiresAt: { gte: now },
});

export async function hasLevelAccess(userId: string, level: string): Promise<boolean> {
  const rows = await db.$queryRaw<{ ok: boolean }[]>`
    SELECT has_active_entitlement(${userId}, ${level}) AS ok`;
  return rows[0]?.ok === true;
}

export interface AccessState {
  isAdmin: boolean;
  /** Niveaux ouverts maintenant (tous pour un SUPER_ADMIN). */
  levels: PackLevel[];
  /** Fin d'accès par niveau ouvert. */
  until: Partial<Record<PackLevel, Date>>;
  /** A déjà eu un pack ou passé un examen : conserve ses résultats. */
  hasHistory: boolean;
  /** Commande en attente la plus récente. */
  pendingOrderReference: string | null;
}

export async function getAccessState(userId: string): Promise<AccessState> {
  const now = new Date();
  const [user, active, past, sessions, pending] = await Promise.all([
    db.user.findUnique({ where: { id: userId }, select: { role: true } }),
    db.entitlement.findMany({
      where: { userId, ...activeAt(now) },
      select: { level: true, expiresAt: true },
    }),
    db.entitlement.count({ where: { userId } }),
    db.examSession.count({ where: { userId } }),
    db.order.findFirst({
      where: { userId, status: "pending", paymentMethod: "orange_money" },
      orderBy: { createdAt: "desc" },
      select: { reference: true },
    }),
  ]);
  const isAdmin = user?.role === "SUPER_ADMIN";
  const until: Partial<Record<PackLevel, Date>> = {};
  for (const row of active) {
    const level = row.level as PackLevel;
    if (!until[level] || until[level]! < row.expiresAt) until[level] = row.expiresAt;
  }
  return {
    isAdmin,
    levels: isAdmin ? ALL_LEVELS : ALL_LEVELS.filter((level) => until[level]),
    until,
    hasHistory: past > 0 || sessions > 0,
    pendingOrderReference: pending?.reference ?? null,
  };
}

type Client = Prisma.TransactionClient | typeof db;

/**
 * Valide une commande (fonction SQL atomique et idempotente). `validatorId`
 * null = confirmation vérifiée par le serveur (webhook de paiement).
 */
export async function validateOrder(
  orderId: string,
  validatorId: string | null,
  client: Client = db,
): Promise<string> {
  const rows = await client.$queryRaw<{ id: string }[]>`
    SELECT validate_order(${orderId}, ${validatorId}) AS id`;
  return rows[0]!.id;
}

export async function rejectOrder(orderId: string, adminId: string): Promise<void> {
  await db.$executeRaw`SELECT reject_order(${orderId}, ${adminId})`;
}

export async function refundOrder(orderId: string, adminId: string): Promise<void> {
  await db.$executeRaw`SELECT refund_order(${orderId}, ${adminId})`;
}

/**
 * Paiement d'un ancien plan (ouvert avant les packs, confirmé après) : le
 * client reçoit le pack B2 correspondant. Idempotent (référence unique) et
 * jamais bloquant pour le paiement lui-même.
 */
export async function grantLegacyPackSafely(providerRef: string): Promise<void> {
  try {
    const payment = await db.payment.findUnique({
      where: { providerRef },
      select: { userId: true, plan: true, orderId: true, status: true, amount: true, currency: true },
    });
    if (!payment || payment.orderId || payment.status !== "SUCCESS") return;
    if (payment.plan !== "STUDENT" && payment.plan !== "PREMIUM") return;
    const reference = `LEG-${providerRef}`;
    const order = await db.order.upsert({
      where: { reference },
      update: {},
      create: {
        reference,
        userId: payment.userId,
        packId: payment.plan === "PREMIUM" ? "reussite_b2" : "essentiel_b2",
        amountXaf: payment.currency === "XAF" ? Math.round(payment.amount) : 0,
        paymentMethod: "legacy",
      },
      select: { id: true },
    });
    await validateOrder(order.id, null);
  } catch (cause) {
    console.error("[entitlements] ancien paiement sans pack, à régulariser", providerRef, cause);
  }
}
