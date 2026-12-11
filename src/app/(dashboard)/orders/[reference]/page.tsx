import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ProofForm } from "@/components/packs/ProofForm";
import { Card } from "@/components/ui";
import { whatsappLink } from "@/config/contact";
import { formatXaf } from "@/config/packs";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { packs } from "@/i18n/messages/packs";
import { getLocale } from "@/i18n/server";

/** Commande Orange Money, réservée à son propriétaire. */
export default async function OrderPage({
  params,
}: {
  params: Promise<{ reference: string }>;
}) {
  const { reference } = await params;
  const userId = (await auth())?.user?.id;
  if (!userId) redirect(`/login?callbackUrl=${encodeURIComponent(`/orders/${reference}`)}`);

  const order = await db.order.findFirst({
    where: { reference, userId, paymentMethod: "orange_money" },
    include: { pack: true, user: { select: { phone: true } } },
  });
  if (!order) notFound();

  const t = packs[await getLocale()].order;
  // Lu côté serveur uniquement : pas besoin d'une variable publique.
  const receiver = process.env.OM_RECEIVER_NUMBER?.trim();
  const pending = order.status === "pending";
  const status =
    order.status === "paid"
      ? { title: t.paid, text: t.paidText }
      : order.status === "rejected"
        ? { title: t.rejected, text: t.rejectedText }
        : order.status === "refunded"
          ? { title: t.refunded, text: "" }
          : order.proofSubmittedAt
            ? { title: t.checking, text: t.checkingText }
            : null;

  return (
    <section className="mx-auto max-w-md space-y-4">
      <h1 className="text-xl font-semibold">{t.title}</h1>
      <p className="text-[13px] text-muted">
        {order.pack.name} {order.pack.level}
      </p>

      {status ? (
        <Card muted className="p-4">
          <p className="text-[14px] font-semibold">{status.title}</p>
          {status.text ? <p className="mt-1 text-[13px]">{status.text}</p> : null}
          {order.status === "paid" ? (
            <Link href="/dashboard" className="mt-2 inline-block text-[13px] text-accent underline">
              {t.start}
            </Link>
          ) : null}
        </Card>
      ) : null}

      <Card className="space-y-3 p-4 text-[13px]">
        <p>
          {t.amount}
          <br />
          <strong className="text-2xl tabular-nums">{formatXaf(order.amountXaf)}</strong>
        </p>
        <p>
          {t.receiver}
          <br />
          {receiver ? (
            <strong className="text-lg tabular-nums">{receiver}</strong>
          ) : (
            <span className="text-danger">{t.receiverMissing}</span>
          )}
        </p>
        <p>
          {t.reference}
          <br />
          <strong className="font-mono text-lg">{order.reference}</strong>
        </p>
        {pending ? (
          <ol className="list-decimal space-y-1 pl-5">
            {t.steps(order.reference).map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
        ) : null}
      </Card>

      {pending ? (
        <ProofForm
          reference={order.reference}
          defaultPhone={order.payerPhone ?? order.user.phone ?? ""}
          defaultTransaction={order.paymentReference ?? ""}
        />
      ) : null}

      <a
        href={whatsappLink(t.whatsappText(order.reference))}
        target="_blank"
        rel="noopener noreferrer"
        className="block rounded-sm border border-border px-3 py-3 text-center text-[14px] font-medium"
      >
        {t.whatsapp}
      </a>
    </section>
  );
}
