import "server-only";
import { db } from "@/lib/db";
import { sendPaymentReceiptEmail } from "@/lib/email";
import { creditsForPlan } from "@/config/credits";
import { formatAmountFr, formatDateFr } from "@/lib/payments/payment-state";

/** Au-delà, on abandonne l'envoi : le webhook ne doit pas pendre. */
const SEND_TIMEOUT_MS = 8_000;

/**
 * Reçu envoyé après l'activation d'un paiement. Ne lève JAMAIS : les droits
 * sont déjà accordés, et une panne d'e-mail ne doit pas faire rejouer un
 * webhook. L'historique reste consultable sur /dashboard/billing.
 */
export async function sendPaymentReceiptSafely(providerRef: string): Promise<void> {
  try {
    const payment = await db.payment.findUnique({
      where: { providerRef },
      select: {
        plan: true,
        amount: true,
        currency: true,
        seats: true,
        order: {
          select: {
            pack: { select: { name: true, level: true } },
            entitlement: { select: { expiresAt: true } },
          },
        },
        user: { select: { email: true, planExpiresAt: true } },
      },
    });
    if (!payment?.user?.email) return;
    // Sièges de centre : leurs propres dates, affichées dans l'espace centre.
    const isCenter = payment.plan === "CENTER";
    const order = payment.order;
    const planName = order
      ? `${order.pack.name} ${order.pack.level}`
      : isCenter
      ? `Centre (${payment.seats ?? 0} places)`
      : payment.plan === "PREMIUM"
        ? "Premium"
        : "Student";
    let timer: ReturnType<typeof setTimeout> | undefined;
    await Promise.race([
      sendPaymentReceiptEmail(payment.user.email, {
        reference: providerRef,
        plan: planName,
        amount: formatAmountFr(payment.amount, payment.currency),
        accessUntil: order?.entitlement
          ? formatDateFr(order.entitlement.expiresAt)
          : !isCenter && payment.user.planExpiresAt
            ? formatDateFr(payment.user.planExpiresAt)
            : null,
        credits: order || isCenter ? null : creditsForPlan(payment.plan),
      }),
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error("délai d'envoi dépassé")), SEND_TIMEOUT_MS);
      }),
    ]).finally(() => clearTimeout(timer));
  } catch (cause) {
    console.error(
      "[reçu] non envoyé pour",
      providerRef,
      cause instanceof Error ? cause.message : "erreur inconnue",
    );
  }
}
