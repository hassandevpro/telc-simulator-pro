import Link from "next/link";
import { redirect } from "next/navigation";
import { CheckoutForm } from "@/components/packs/CheckoutForm";
import { formatXaf } from "@/config/packs";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { sellablePack } from "@/lib/orders";
import { packs } from "@/i18n/messages/packs";
import { getLocale } from "@/i18n/server";

export default async function CheckoutPage({
  params,
}: {
  params: Promise<{ packId: string }>;
}) {
  const { packId } = await params;
  const userId = (await auth())?.user?.id;
  if (!userId) redirect(`/login?callbackUrl=${encodeURIComponent(`/checkout/${packId}`)}`);
  const pack = await sellablePack(packId);
  if (!pack) redirect("/packs");

  const t = packs[await getLocale()];
  const user = await db.user.findUnique({ where: { id: userId }, select: { phone: true } });

  return (
    <section className="mx-auto max-w-md">
      <h1 className="text-xl font-semibold">{t.checkout.title}</h1>
      <p className="mt-1 mb-5 text-[14px]">
        {pack.name} {pack.level} · <strong>{formatXaf(pack.priceXaf)}</strong> ·{" "}
        {t.duration(pack.durationDays)}
      </p>
      <CheckoutForm
        packId={pack.id}
        asksExamDate={pack.asksExamDate}
        defaultPhone={user?.phone ?? ""}
        camerPayEnabled={Boolean(process.env.CAMERPAY_API_TOKEN)}
      />
      <Link href="/packs" className="mt-5 inline-block text-[13px] text-accent underline">
        {t.checkout.back}
      </Link>
    </section>
  );
}
