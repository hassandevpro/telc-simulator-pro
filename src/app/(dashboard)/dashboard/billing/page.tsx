import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { getCurrentUserPlan } from "@/lib/billing";
import { creditBalanceFor } from "@/lib/center-seats";
import { formatAmountFr, formatDate, paymentViewState } from "@/lib/payments/payment-state";
import { Card } from "@/components/ui";
import { whatsappLink } from "@/config/contact";
import { account } from "@/i18n/messages/account";
import { getLocale } from "@/i18n/server";

/** Historique des paiements du compte connecté, et accès en cours. */
export default async function BillingPage() {
  const userId = (await auth())?.user?.id;
  if (!userId) redirect("/login?callbackUrl=/dashboard/billing");

  const locale = await getLocale();
  const dictionary = account[locale];
  const t = dictionary.billing;
  const [plan, owner, credits, payments] = await Promise.all([
    getCurrentUserPlan(),
    db.user.findUnique({ where: { id: userId }, select: { planExpiresAt: true } }),
    creditBalanceFor(db, userId),
    db.payment.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: 50,
      select: {
        providerRef: true,
        plan: true,
        amount: true,
        currency: true,
        status: true,
        createdAt: true,
        seats: true,
      },
    }),
  ]);

  return (
    <section className="mx-auto max-w-2xl">
      <h1 className="text-xl font-semibold">{t.title}</h1>

      <Card muted className="mt-4 p-4 text-[13px]">
        <p>
          {t.currentPlan} <strong>{dictionary.plans[plan] ?? plan}</strong>
          {plan !== "FREE" && owner?.planExpiresAt
            ? t.until(formatDate(owner.planExpiresAt, locale))
            : ""}
        </p>
        <p className="mt-1">
          {t.creditsAvailable} <strong>{credits}</strong> {t.creditRule}
        </p>
      </Card>

      {payments.length === 0 ? (
        <p className="mt-6 text-[13px] text-muted">
          {t.none}{" "}
          <Link href="/pricing" className="text-accent underline underline-offset-2">
            {t.seeOffers}
          </Link>
        </p>
      ) : (
        <ul className="mt-6 space-y-2">
          {payments.map((payment) => {
            const state = paymentViewState(payment);
            return (
              <li key={payment.providerRef}>
                <Card className="p-3 text-[13px]">
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="font-medium">
                      {dictionary.plans[payment.plan] ?? payment.plan}
                      {payment.plan === "CENTER" ? ` ${t.seats(payment.seats ?? 0)}` : ""}
                    </span>
                    <span className="shrink-0 tabular-nums">
                      {formatAmountFr(payment.amount, payment.currency)}
                    </span>
                  </div>
                  <div className="mt-1 flex items-baseline justify-between gap-3 text-[12px] text-muted">
                    <span>{formatDate(payment.createdAt, locale)}</span>
                    <span className={state === "failed" ? "text-danger" : ""}>
                      {dictionary.paymentState[state]}
                    </span>
                  </div>
                  <p className="mt-1 break-all text-[11px] text-muted">
                    {t.reference} {payment.providerRef}
                  </p>
                  {state === "waiting" || state === "expired" ? (
                    <Link
                      href={`/payment/${encodeURIComponent(payment.providerRef)}`}
                      className="mt-1 inline-block py-1 text-[12px] text-accent underline underline-offset-2"
                    >
                      {t.follow}
                    </Link>
                  ) : null}
                </Card>
              </li>
            );
          })}
        </ul>
      )}

      <p className="mt-6 text-[12px] text-muted">
        {t.question}{" "}
        <a
          href={whatsappLink(t.whatsappText)}
          target="_blank"
          rel="noopener noreferrer"
          className="text-accent underline underline-offset-2"
        >
          {t.whatsappLink}
        </a>
        .
      </p>
    </section>
  );
}
