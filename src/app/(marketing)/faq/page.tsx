import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/legal/LegalPage";
import { GUARANTEE } from "@/config/packs";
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
    guarantee: GUARANTEE[locale],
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
