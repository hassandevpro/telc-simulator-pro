import "server-only";
import { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";

/**
 * AJUSTEMENT MANUEL d'un accès payé, décidé par un administrateur :
 * prolongation (geste commercial, panne) ou retrait (remboursement fait chez
 * le prestataire). Rien n'est jamais automatique : un remboursement chez le
 * prestataire ne change RIEN ici tant qu'un administrateur n'agit pas.
 *
 * Garanties :
 *  - seul un paiement CONFIRMÉ (SUCCESS) sert de base : un paiement en attente
 *    ne s'active que par le webhook ou la réconciliation (lib/billing.ts) ;
 *    le statut d'un paiement n'est jamais modifié ici ;
 *  - un envoi répété (même requestId) ne s'applique qu'une fois ;
 *  - une transaction, avec verrous de ligne (centre puis compte, même ordre
 *    que l'achat de sièges) ;
 *  - un droit « sans échéance » n'est jamais raccourci ni daté ;
 *  - les crédits ne deviennent jamais négatifs ;
 *  - chaque ajustement est journalisé avec l'état avant et après.
 */

const DAY_MS = 86_400_000;
export const MAX_ADJUST_DAYS = 3650;
export const MAX_ADJUST_CREDITS = 10_000;
/** Année des sièges « sans échéance » repris par la migration (31/12/2099). */
const OPEN_ENDED_YEAR = 2099;

export interface AdjustInput {
  paymentRef: string;
  adminId: string;
  requestId: string;
  direction: "EXTEND" | "REVOKE";
  days: number;
  credits: number;
  reason: string;
}

export type AdjustResult =
  | { ok: true; days: number; credits: number; planAfter: string; expiresAfter: Date | null }
  | { ok: false; status: number; code: string; error: string };

class Refusal extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message);
  }
}

const whole = (value: number, max: number) =>
  Number.isInteger(value) && value >= 0 && value <= max;

export async function adjustAccess(input: AdjustInput): Promise<AdjustResult> {
  try {
    const reason = input.reason.trim();
    if (reason.length < 3) throw new Refusal(400, "REASON_REQUIRED", "Indiquez un motif.");
    if (!whole(input.days, MAX_ADJUST_DAYS) || !whole(input.credits, MAX_ADJUST_CREDITS)) {
      throw new Refusal(400, "INVALID_AMOUNT", "Jours ou crédits hors limites.");
    }
    if (input.days === 0 && input.credits === 0) {
      throw new Refusal(400, "NOTHING_TO_DO", "Indiquez des jours ou des crédits.");
    }
    return await db.$transaction((tx) => apply(tx, input, reason), { timeout: 15_000 });
  } catch (cause) {
    return refusalResult(cause);
  }
}

async function apply(
  tx: Prisma.TransactionClient,
  input: AdjustInput,
  reason: string,
): Promise<AdjustResult> {
  const now = Date.now();
  const sign = input.direction === "EXTEND" ? 1 : -1;
  const payment = await tx.payment.findUnique({ where: { providerRef: input.paymentRef } });
  if (!payment) throw new Refusal(404, "NOT_FOUND", "Paiement inconnu.");
  if (payment.status !== "SUCCESS") {
    throw new Refusal(
      409,
      "PAYMENT_NOT_CONFIRMED",
      "Ce paiement n’est pas confirmé : aucun accès ne peut être ajusté à partir de lui.",
    );
  }

  // Verrous : centre d'abord (comme grantCenterSeats), puis compte.
  const center =
    payment.plan === "CENTER"
      ? await tx.center.findUnique({ where: { ownerId: payment.userId }, select: { id: true } })
      : null;
  if (center) await tx.$queryRaw`SELECT "id" FROM "Center" WHERE "id" = ${center.id} FOR UPDATE`;
  await tx.$queryRaw`SELECT "id" FROM "User" WHERE "id" = ${payment.userId} FOR UPDATE`;
  const user = await tx.user.findUniqueOrThrow({
    where: { id: payment.userId },
    select: { plan: true, planExpiresAt: true, credits: true },
  });

  // Écrit en premier : un requestId déjà vu annule toute la transaction.
  const entry = await tx.accessAdjustment.create({
    data: {
      requestId: input.requestId,
      paymentRef: payment.providerRef,
      userId: payment.userId,
      adminId: input.adminId,
      direction: input.direction,
      days: 0,
      credits: 0,
      reason,
      planBefore: user.plan,
      planExpiresBefore: user.planExpiresAt,
      planAfter: user.plan,
      planExpiresAfter: user.planExpiresAt,
    },
    select: { id: true },
  });

  // Crédits : un retrait s'arrête à zéro. Dotation d'un renouvellement pas
  // encore versée : le retrait la réduit d'abord, sinon elle arriverait plus tard.
  let appliedCredits = input.credits;
  let balanceChange = sign * input.credits;
  let pendingRemoved = 0;

  let appliedDays = 0;
  let plan = user.plan as string;
  let expiresAt = user.planExpiresAt;

  if (payment.plan === "CENTER") {
    const grant = await tx.centerSeatGrant.findUnique({
      where: { paymentRef: payment.providerRef },
    });
    if (input.direction === "REVOKE" && grant && grant.creditedAt === null) {
      pendingRemoved = Math.min(grant.credits, input.credits);
      if (pendingRemoved > 0) {
        await tx.centerSeatGrant.update({
          where: { id: grant.id },
          data: { credits: { decrement: pendingRemoved } },
        });
      }
    }
    if (input.days > 0) {
      if (!grant || !center) {
        throw new Refusal(
          409,
          "NO_SEAT_GRANT",
          "Aucune période de places n’est rattachée à ce paiement : seuls les crédits sont ajustables.",
        );
      }
      if (grant.expiresAt.getUTCFullYear() >= OPEN_ENDED_YEAR) {
        throw openEnded();
      }
      const end = grant.expiresAt.getTime();
      let newEnd: number;
      if (input.direction === "EXTEND") {
        const queued = await tx.centerSeatGrant.count({
          where: { centerId: center.id, id: { not: grant.id }, startsAt: { gte: grant.expiresAt } },
        });
        if (queued > 0) {
          throw new Refusal(
            409,
            "RENEWAL_QUEUED",
            "Un renouvellement suit cette période : la prolonger doublerait les places. Prolongez le paiement le plus récent.",
          );
        }
        newEnd = Math.max(end, now) + input.days * DAY_MS;
        appliedDays = input.days;
      } else {
        // Jamais avant maintenant, ni avant le début d'une période à venir.
        const floor = Math.min(end, Math.max(now, grant.startsAt.getTime()));
        newEnd = Math.max(floor, end - input.days * DAY_MS);
        appliedDays = Math.ceil((end - newEnd) / DAY_MS);
      }
      await tx.centerSeatGrant.update({
        where: { id: grant.id },
        data: { expiresAt: new Date(newEnd) },
      });
      // Le plan CENTER du propriétaire suit la dernière période encore valable.
      // Un Student/Premium personnel n'est pas touché.
      if (plan === "CENTER" && expiresAt !== null) {
        const last = await tx.centerSeatGrant.aggregate({
          where: { centerId: center.id, expiresAt: { gt: new Date(now) } },
          _max: { expiresAt: true },
        });
        expiresAt = last._max.expiresAt;
        if (!expiresAt) plan = "FREE";
      } else if (input.direction === "EXTEND" && plan === "FREE") {
        plan = "CENTER";
        expiresAt = new Date(newEnd);
      }
    }
  } else if (input.days > 0) {
    if (plan !== "FREE" && expiresAt === null) throw openEnded();
    const end = expiresAt?.getTime() ?? 0;
    const active = plan !== "FREE" && end > now;
    if (input.direction === "EXTEND") {
      // Accès en cours : on le prolonge tel quel (jamais de rétrogradation).
      // Sinon : l'offre de ce paiement, à partir de maintenant.
      if (!active) plan = payment.plan;
      expiresAt = new Date((active ? end : now) + input.days * DAY_MS);
      appliedDays = input.days;
    } else {
      if (!active) throw new Refusal(409, "NO_ACTIVE_ACCESS", "Aucun accès en cours à retirer.");
      const newEnd = end - input.days * DAY_MS;
      appliedDays = Math.min(input.days, Math.ceil((end - now) / DAY_MS));
      if (newEnd <= now) {
        plan = "FREE";
        expiresAt = null;
      } else {
        expiresAt = new Date(newEnd);
      }
    }
  }

  if (input.direction === "REVOKE") {
    const fromBalance = Math.min(Math.max(user.credits, 0), input.credits - pendingRemoved);
    balanceChange = -fromBalance;
    appliedCredits = pendingRemoved + fromBalance;
  }

  await tx.user.update({
    where: { id: payment.userId },
    data: {
      plan: plan as typeof user.plan,
      planExpiresAt: expiresAt,
      ...(balanceChange === 0 ? {} : { credits: { increment: balanceChange } }),
    },
  });
  await tx.accessAdjustment.update({
    where: { id: entry.id },
    data: {
      days: appliedDays,
      credits: appliedCredits,
      planAfter: plan,
      planExpiresAfter: expiresAt,
    },
  });
  return { ok: true, days: appliedDays, credits: appliedCredits, planAfter: plan, expiresAfter: expiresAt };
}

export interface ManualAccessInput {
  userId: string;
  adminId: string;
  requestId: string;
  reason: string;
  change:
    | { action: "grant"; plan: "STUDENT" | "PREMIUM"; days: number; credits: number }
    | { action: "remove" };
}

/**
 * Accès accordé ou retiré SANS paiement sur le site (vente hors ligne, geste,
 * erreur à corriger). Aucun paiement n'est créé : le journal porte la
 * référence « manuel:<requestId> ».
 *  - un accès accordé a toujours une date de fin ;
 *  - un accès en cours est prolongé, jamais rétrogradé ;
 *  - le retrait remet l'offre à FREE et ne touche pas aux crédits.
 */
export async function setManualAccess(input: ManualAccessInput): Promise<AdjustResult> {
  try {
    const reason = input.reason.trim();
    if (reason.length < 3) throw new Refusal(400, "REASON_REQUIRED", "Indiquez un motif.");
    const { change } = input;
    if (
      change.action === "grant" &&
      (!whole(change.days, MAX_ADJUST_DAYS) ||
        change.days === 0 ||
        !whole(change.credits, MAX_ADJUST_CREDITS))
    ) {
      throw new Refusal(400, "INVALID_AMOUNT", "Indiquez au moins un jour et des crédits valides.");
    }
    return await db.$transaction((tx) => applyManual(tx, input, reason), { timeout: 15_000 });
  } catch (cause) {
    return refusalResult(cause);
  }
}

async function applyManual(
  tx: Prisma.TransactionClient,
  input: ManualAccessInput,
  reason: string,
): Promise<AdjustResult> {
  const now = Date.now();
  const { change, userId } = input;
  await tx.$queryRaw`SELECT "id" FROM "User" WHERE "id" = ${userId} FOR UPDATE`;
  const user = await tx.user.findUnique({
    where: { id: userId },
    select: { plan: true, planExpiresAt: true },
  });
  if (!user) throw new Refusal(404, "NOT_FOUND", "Compte inconnu.");

  let plan: typeof user.plan = "FREE";
  let expiresAt: Date | null = null;
  let days = 0;
  let credits = 0;
  if (change.action === "grant") {
    const active =
      user.plan !== "FREE" &&
      (user.planExpiresAt === null || user.planExpiresAt.getTime() > now);
    if (active && user.planExpiresAt === null) {
      throw new Refusal(
        409,
        "OPEN_ENDED",
        "Ce compte a un accès « sans échéance ». Retirez-le d’abord si vous voulez fixer une durée.",
      );
    }
    if (active && user.plan === "CENTER") {
      throw new Refusal(
        409,
        "CENTER_ACTIVE",
        "Accès Centre en cours : il se gère avec les places du centre.",
      );
    }
    if (active && user.plan === "PREMIUM" && change.plan === "STUDENT") {
      throw new Refusal(
        409,
        "NO_DOWNGRADE",
        "Premium est en cours : prolongez Premium, ou retirez-le d’abord.",
      );
    }
    plan = change.plan;
    expiresAt = new Date(
      (active ? user.planExpiresAt!.getTime() : now) + change.days * DAY_MS,
    );
    days = change.days;
    credits = change.credits;
  } else if (user.plan === "FREE") {
    throw new Refusal(409, "NO_ACTIVE_ACCESS", "Ce compte n’a aucune offre à retirer.");
  }

  await tx.accessAdjustment.create({
    data: {
      requestId: input.requestId,
      paymentRef: `manuel:${input.requestId}`,
      userId,
      adminId: input.adminId,
      direction: change.action === "grant" ? "GRANT" : "REMOVE",
      days,
      credits,
      reason,
      planBefore: user.plan,
      planExpiresBefore: user.planExpiresAt,
      planAfter: plan,
      planExpiresAfter: expiresAt,
    },
  });
  await tx.user.update({
    where: { id: userId },
    data: {
      plan,
      planExpiresAt: expiresAt,
      ...(credits > 0 ? { credits: { increment: credits } } : {}),
    },
  });
  return { ok: true, days, credits, planAfter: plan, expiresAfter: expiresAt };
}

function refusalResult(cause: unknown): AdjustResult {
  if (cause instanceof Refusal) {
    return { ok: false, status: cause.status, code: cause.code, error: cause.message };
  }
  if ((cause as { code?: string })?.code === "P2002") {
    return {
      ok: false,
      status: 409,
      code: "ALREADY_APPLIED",
      error: "Cet ajustement a déjà été appliqué.",
    };
  }
  throw cause;
}

function openEnded(): Refusal {
  return new Refusal(
    409,
    "OPEN_ENDED",
    "Accès « sans échéance » (droit historique) : sa durée n’est pas modifiable ici. Seuls les crédits le sont.",
  );
}
