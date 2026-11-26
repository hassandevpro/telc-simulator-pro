import { notFound, redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatAmountFr, paymentViewState } from "@/lib/payments/payment-state";
import { PaymentTracker } from "@/components/payments/PaymentTracker";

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
    select: { status: true, createdAt: true, plan: true, amount: true, currency: true, seats: true },
  });
  if (!payment) notFound();

  const offer =
    payment.plan === "CENTER"
      ? `Centre (${payment.seats ?? 0} places)`
      : payment.plan === "PREMIUM"
        ? "Premium"
        : "Student";

  return (
    <section lang="fr" className="mx-auto max-w-md">
      <h1 className="text-xl font-semibold">Suivi du paiement</h1>
      <p className="mt-1 mb-4 text-[13px] text-muted">
        {offer} · {formatAmountFr(payment.amount, payment.currency)}
      </p>
      <PaymentTracker
        reference={ref}
        initialState={paymentViewState(payment)}
        successHref={
          payment.plan === "CENTER"
            ? "/center"
            : `/dashboard?payment=success&ref=${encodeURIComponent(ref)}`
        }
      />
    </section>
  );
}
