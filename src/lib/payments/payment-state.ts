import { PENDING_EXPIRY_MINUTES } from "@/config/payments";
import { INTL_TAG, type Locale } from "@/i18n/config";

/** État montré au client. « expired » n'existe pas en base (voir config). */
export type PaymentViewState = "waiting" | "success" | "failed" | "expired";

export function paymentViewState(
  payment: { status: string; createdAt: Date },
  now: number = Date.now(),
): PaymentViewState {
  if (payment.status === "SUCCESS") return "success";
  if (payment.status === "FAILED") return "failed";
  return now - payment.createdAt.getTime() > PENDING_EXPIRY_MINUTES * 60_000
    ? "expired"
    : "waiting";
}

export const PAYMENT_STATE_LABEL_FR: Record<PaymentViewState, string> = {
  waiting: "En attente de confirmation",
  success: "Payé",
  failed: "Échoué",
  expired: "Expiré (non confirmé)",
};

/** « 6 500 FCFA », « 9,90 € ». */
export function formatAmountFr(amount: number, currency: string): string {
  if (currency === "XAF") return `${Math.round(amount).toLocaleString("fr-FR")} FCFA`;
  return new Intl.NumberFormat("fr-FR", { style: "currency", currency }).format(amount);
}

export function formatDate(date: Date, locale: Locale): string {
  return date.toLocaleDateString(INTL_TAG[locale], {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Africa/Douala",
  });
}

export const formatDateFr = (date: Date): string => formatDate(date, "fr");
