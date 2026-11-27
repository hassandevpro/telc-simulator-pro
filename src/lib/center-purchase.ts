import "server-only";
import { seatPeriodState } from "@/lib/center-seats";
import {
  quoteCenterPurchase,
  type Currency,
  type QuoteResult,
  type RequestedMode,
} from "@/lib/center-pricing";
import { db } from "@/lib/db";
import { DEFAULT_LOCALE, type Locale } from "@/i18n/config";
import { pricing } from "@/i18n/messages/pricing";

/**
 * Devis d'un achat de sièges pour le centre de `userId`, calculé sur l'état
 * RÉEL des sièges en base. Le montant, le mode et les dates viennent
 * toujours d'ici — jamais du navigateur, qui ne propose que `seats` et le
 * choix « renouveler » / « ajouter ».
 */
export async function prepareCenterPurchase(input: {
  userId: string;
  seats: number;
  requested?: RequestedMode;
  currency: Currency;
  now?: Date;
}): Promise<QuoteResult> {
  const center = await db.center.findUnique({
    where: { ownerId: input.userId },
    select: { id: true },
  });
  const state = center
    ? await seatPeriodState(db, center.id, input.now)
    : { activeEnd: null, lastEnd: null };
  return quoteCenterPurchase({
    state,
    seats: input.seats,
    requested: input.requested,
    currency: input.currency,
    now: input.now,
  });
}

/** Corps et statut HTTP d'un devis refusé — communs aux routes de paiement et au devis. */
export function quoteErrorResponse(
  result: Extract<QuoteResult, { ok: false }>,
  locale: Locale = DEFAULT_LOCALE,
): {
  status: number;
  body: Record<string, unknown>;
} {
  if (result.code === "CENTER_OPEN_ENDED") {
    return {
      status: 409,
      body: {
        error: pricing[locale].api.openEndedCenter,
        code: result.code,
      },
    };
  }
  return {
    status: 409,
    body: {
      error: pricing[locale].api.chooseMode,
      code: result.code,
      activeEnd: result.activeEnd.getTime(),
      lastEnd: result.lastEnd.getTime(),
    },
  };
}
