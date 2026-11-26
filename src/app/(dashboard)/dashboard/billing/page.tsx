import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { getCurrentUserPlan } from "@/lib/billing";
import { creditBalanceFor } from "@/lib/center-seats";
import {
  PAYMENT_STATE_LABEL_FR,
  formatAmountFr,
  formatDateFr,
  paymentViewState,
} from "@/lib/payments/payment-state";
import { Card } from "@/components/ui";
import { whatsappLink } from "@/config/contact";

const PLAN_NAME: Record<string, string> = {
  FREE: "Gratuit",
  STUDENT: "Student",
  PREMIUM: "Premium",
  CENTER: "Centre",
};

/** Historique des paiements du compte connecté, et accès en cours. */
export default async function BillingPage() {
  const userId = (await auth())?.user?.id;
  if (!userId) redirect("/login?callbackUrl=/dashboard/billing");

  const [plan, account, credits, payments] = await Promise.all([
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
    <section lang="fr" className="mx-auto max-w-2xl">
      <h1 className="text-xl font-semibold">Mes paiements</h1>

      <Card muted className="mt-4 p-4 text-[13px]">
        <p>
          Offre actuelle : <strong>{PLAN_NAME[plan] ?? plan}</strong>
          {plan !== "FREE" && account?.planExpiresAt
            ? ` · accès jusqu’au ${formatDateFr(account.planExpiresAt)}`
            : ""}
        </p>
        <p className="mt-1">
          Crédits disponibles : <strong>{credits}</strong> (1 crédit = 1 examen complet)
        </p>
      </Card>

      {payments.length === 0 ? (
        <p className="mt-6 text-[13px] text-muted">
          Aucun paiement pour le moment.{" "}
          <Link href="/pricing" className="text-accent underline underline-offset-2">
            Voir les offres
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
                      {PLAN_NAME[payment.plan] ?? payment.plan}
                      {payment.plan === "CENTER" ? ` (${payment.seats ?? 0} places)` : ""}
                    </span>
                    <span className="shrink-0 tabular-nums">
                      {formatAmountFr(payment.amount, payment.currency)}
                    </span>
                  </div>
                  <div className="mt-1 flex items-baseline justify-between gap-3 text-[12px] text-muted">
                    <span>{formatDateFr(payment.createdAt)}</span>
                    <span className={state === "failed" ? "text-danger" : ""}>
                      {PAYMENT_STATE_LABEL_FR[state]}
                    </span>
                  </div>
                  <p className="mt-1 break-all text-[11px] text-muted">
                    Référence : {payment.providerRef}
                  </p>
                  {state === "waiting" || state === "expired" ? (
                    <Link
                      href={`/payment/${encodeURIComponent(payment.providerRef)}`}
                      className="mt-1 inline-block py-1 text-[12px] text-accent underline underline-offset-2"
                    >
                      Suivre ce paiement
                    </Link>
                  ) : null}
                </Card>
              </li>
            );
          })}
        </ul>
      )}

      <p className="mt-6 text-[12px] text-muted">
        Une question sur un paiement ?{" "}
        <a
          href={whatsappLink("Bonjour, j’ai une question sur un paiement TELC Simulator Pro.")}
          target="_blank"
          rel="noopener noreferrer"
          className="text-accent underline underline-offset-2"
        >
          Écrivez-nous sur WhatsApp
        </a>
        .
      </p>
    </section>
  );
}
