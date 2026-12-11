import type { Metadata } from "next";
import Link from "next/link";
import { Card } from "@/components/ui";
import { PackCards } from "@/components/packs/PackCards";
import { whatsappLink } from "@/config/contact";
import { DEFAULT_LEVEL } from "@/config/packs";
import { auth } from "@/lib/auth";
import { landing } from "@/i18n/messages/landing";
import { system } from "@/i18n/messages/system";
import { getLocale } from "@/i18n/server";

// Liens habillés en boutons : un <button> dans un <a> serait du HTML invalide.
const primary =
  "inline-flex items-center justify-center rounded-sm border border-accent bg-accent px-5 py-3 text-[15px] font-semibold text-white hover:bg-[#1e40af]";
const secondary =
  "inline-flex items-center justify-center rounded-sm border border-border bg-background px-4 py-3 text-[14px] font-medium hover:bg-surface";
const heading = "text-[13px] font-semibold uppercase tracking-wide text-muted";

export async function generateMetadata(): Promise<Metadata> {
  const t = system[await getLocale()].seo.home;
  return { title: t.title, description: t.description, alternates: { canonical: "/" } };
}

/** Page de vente : tous les boutons d'action mènent au choix d'un pack. */
export default async function LandingPage() {
  const locale = await getLocale();
  const t = landing[locale];
  const loggedIn = Boolean((await auth().catch(() => null))?.user?.id);

  return (
    <div className="space-y-12">
      <section className="border-b border-border pb-10 pt-4">
        <p className="text-[12px] uppercase tracking-widest text-muted">{t.eyebrow}</p>
        <h1 className="mt-3 max-w-2xl text-3xl font-semibold leading-tight">{t.title}</h1>
        <p className="mt-3 max-w-xl text-[14px] leading-relaxed text-muted">{t.intro}</p>
        <div className="mt-6 flex flex-col gap-2 sm:flex-row">
          <Link href="#packs" className={primary}>
            {t.choosePack}
          </Link>
          {loggedIn ? (
            <Link href="/dashboard" className={secondary}>
              {t.toDashboard}
            </Link>
          ) : null}
        </div>
      </section>

      <section>
        <h2 className={heading}>{t.previewTitle}</h2>
        <figure className="mt-3">
          {/* Deux cadrages, un seul téléchargé selon la largeur d'écran. */}
          <picture>
            <source
              media="(min-width: 640px)"
              srcSet="/apercu/examen-desktop.webp"
              width={1100}
              height={680}
            />
            <img
              src="/apercu/examen-mobile.webp"
              alt={t.previewAlt}
              width={780}
              height={1440}
              loading="lazy"
              decoding="async"
              className="mx-auto h-auto w-full max-w-[300px] rounded-sm border border-border sm:max-w-full"
            />
          </picture>
          <figcaption className="mt-2 text-[12px] text-muted">{t.previewCaption}</figcaption>
        </figure>
      </section>

      <section className="scroll-mt-4">
        <h2 className={`mb-3 ${heading}`}>{t.pricesTitle}</h2>
        <PackCards level={DEFAULT_LEVEL} locale={locale} loggedIn={loggedIn} />
      </section>

      <section>
        <h2 className={heading}>{t.whyTitle}</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {t.features.map((feature) => (
            <Card key={feature.title} className="p-4">
              <h3 className="text-[14px] font-semibold">{feature.title}</h3>
              <p className="mt-1.5 text-[13px] leading-relaxed text-muted">{feature.text}</p>
            </Card>
          ))}
        </div>
      </section>

      <section>
        <h2 className={heading}>{t.howTitle}</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-3">
          {t.steps.map((item, index) => (
            <Card key={item.title} muted className="p-4">
              <span className="font-mono text-[13px] text-muted">{index + 1}</span>
              <h3 className="mt-1 text-[14px] font-semibold">{item.title}</h3>
              <p className="mt-1.5 text-[13px] leading-relaxed text-muted">{item.text}</p>
            </Card>
          ))}
        </div>
      </section>

      <section>
        <h2 className={heading}>{t.faqTitle}</h2>
        <div className="mt-2 max-w-2xl">
          {t.faq.map((item) => (
            <details key={item.q} className="border-b border-border">
              <summary className="cursor-pointer py-3 text-[14px] font-medium">{item.q}</summary>
              <p className="pb-3 text-[13px] leading-relaxed text-muted">{item.a}</p>
            </details>
          ))}
        </div>
        <Link href="/faq" className="mt-2 inline-block py-2 text-[13px] text-accent underline underline-offset-2">
          {t.allQuestions}
        </Link>
      </section>

      <section className="border-t border-border pb-4 pt-8">
        <p className="text-[16px] font-semibold">{t.finalTitle}</p>
        <div className="mt-3 flex flex-col gap-2 sm:flex-row">
          <Link href="/packs" className={primary}>
            {t.choosePack}
          </Link>
          <a
            href={whatsappLink(t.whatsappText)}
            target="_blank"
            rel="noopener noreferrer"
            className={secondary}
          >
            {t.whatsapp}
          </a>
        </div>
      </section>
    </div>
  );
}
