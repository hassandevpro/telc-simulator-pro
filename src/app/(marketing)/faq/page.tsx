import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/legal/LegalPage";
import { PLAN_CREDITS } from "@/config/credits";
import { CAMERPAY_MTN_ENABLED } from "@/config/payments";
import { PLAN_PRICES } from "@/config/pricing";
import { common } from "@/i18n/messages/common";
import { faq } from "@/i18n/messages/faq";
import { getLocale } from "@/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = faq[await getLocale()];
  return { title: t.metaTitle, description: t.metaDescription, alternates: { canonical: "/faq" } };
}

export default async function FaqPage() {
  const locale = await getLocale();
  const t = faq[locale];
  const items = t.items({
    notAffiliated: common[locale].footer.notAffiliated,
    demoCredits: PLAN_CREDITS.FREE,
    days: PLAN_PRICES.STUDENT.durationDays,
    mtn: CAMERPAY_MTN_ENABLED,
  });

  return (
    <LegalPage title={t.title} lang={locale}>
      {items.map((item) => (
        <details key={item.q} className="border-b border-border">
          <summary className="cursor-pointer py-3 text-[14px] font-medium">{item.q}</summary>
          <p className="pb-3 text-[14px]">
            {item.a}
            {item.link ? (
              <>
                {" "}
                <Link href={item.link.href} className="text-accent underline underline-offset-2">
                  {item.link.label}
                </Link>
                {item.after}
              </>
            ) : null}
          </p>
        </details>
      ))}
    </LegalPage>
  );
}
