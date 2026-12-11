import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { getAccessState } from "@/lib/entitlements";
import { formatDate } from "@/lib/payments/payment-state";
import { Card } from "@/components/ui";
import { whatsappLink } from "@/config/contact";
import { formatXaf } from "@/config/packs";
import { account } from "@/i18n/messages/account";
import { getLocale } from "@/i18n/server";

/** Commandes du compte connecté, et accès en cours. */
export default async function BillingPage() {
  const userId = (await auth())?.user?.id;
  if (!userId) redirect("/login?callbackUrl=/dashboard/billing");

  const locale = await getLocale();
  const dictionary = account[locale];
  const t = dictionary.billing;
  const [state, orders] = await Promise.all([
    getAccessState(userId),
    db.order.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: 50,
      include: { pack: { select: { name: true, level: true } } },
    }),
  ]);

  return (
    <section className="mx-auto max-w-2xl">
      <h1 className="text-xl font-semibold">{t.title}</h1>

      <Card muted className="mt-4 p-4 text-[13px]">
        <p>
          {t.currentPlan}{" "}
          <strong>
            {state.isAdmin
              ? "∞"
              : state.levels
                  .map((level) => `${level} · ${dictionary.untilShort(formatDate(state.until[level]!, locale))}`)
                  .join(", ") || dictionary.noPack}
          </strong>
        </p>
      </Card>

      {orders.length === 0 ? (
        <p className="mt-6 text-[13px] text-muted">
          {t.none}{" "}
          <Link href="/packs" className="text-accent underline underline-offset-2">
            {t.seeOffers}
          </Link>
        </p>
      ) : (
        <ul className="mt-6 space-y-2">
          {orders.map((order) => {
            const status =
              order.status === "pending" && order.proofSubmittedAt
                ? "checking"
                : (order.status as keyof typeof dictionary.orderStatus);
            return (
              <li key={order.id}>
                <Card className="p-3 text-[13px]">
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="font-medium">
                      {order.pack.name} {order.pack.level}
                    </span>
                    <span className="shrink-0 tabular-nums">{formatXaf(order.amountXaf)}</span>
                  </div>
                  <div className="mt-1 flex items-baseline justify-between gap-3 text-[12px] text-muted">
                    <span>{formatDate(order.createdAt, locale)}</span>
                    <span className={status === "rejected" ? "text-danger" : ""}>
                      {dictionary.orderStatus[status]}
                    </span>
                  </div>
                  <p className="mt-1 break-all text-[11px] text-muted">
                    {t.reference} {order.reference}
                  </p>
                  {order.status === "pending" && order.paymentMethod === "orange_money" ? (
                    <Link
                      href={`/orders/${order.reference}`}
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
