import { notFound, redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatAmountFr, paymentViewState } from "@/lib/payments/payment-state";
import { PaymentTracker } from "@/components/payments/PaymentTracker";
import { account } from "@/i18n/messages/account";
import { getLocale } from "@/i18n/server";

/**
 * Suivi d'un paiement, réservé à son propriétaire. C'est aussi l'adresse de
 * retour donnée à CamerPay : y arriver n'active rien.
 */
export default async function PaymentPage({
  params,
}: {
  params: Promise<{ ref: string }>;
}) {
  const { ref } = await params;
  const userId = (await auth())?.user?.id;
  if (!userId) redirect(`/login?callbackUrl=${encodeURIComponent(`/payment/${ref}`)}`);

  const payment = await db.payment.findFirst({
    where: { providerRef: ref, userId },
    select: { status: true, createdAt: true, plan: true, amount: true, currency: true, seats: true, order: { select: { pack: { select: { name: true, level: true } } } } },
  });
  if (!payment) notFound();

  const t = account[await getLocale()].tracker;
  const offer = payment.order
    ? `${payment.order.pack.name} ${payment.order.pack.level}`
    : payment.plan === "CENTER"
      ? t.centerOffer(payment.seats ?? 0)
      : payment.plan === "PREMIUM"
        ? "Premium"
        : "Student";

  return (
    <section className="mx-auto max-w-md">
      <h1 className="text-xl font-semibold">{t.title}</h1>
      <p className="mt-1 mb-4 text-[13px] text-muted">
        {offer} · {formatAmountFr(payment.amount, payment.currency)}
      </p>
      <PaymentTracker
        reference={ref}
        initialState={paymentViewState(payment)}
        successHref="/dashboard"
      />
    </section>
  );
}
