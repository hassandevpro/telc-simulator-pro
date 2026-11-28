import type { Metadata } from "next";
import Link from "next/link";
import { Card } from "@/components/ui";
import { whatsappLink } from "@/config/contact";
import { PLAN_CREDITS } from "@/config/credits";
import { CAMERPAY_MTN_ENABLED } from "@/config/payments";
import { CENTER_SEAT_PRICE, PLAN_PRICES } from "@/config/pricing";
import { auth } from "@/lib/auth";
import { formatAmountFr } from "@/lib/payments/payment-state";
import { LESSONS, TRACKS } from "@/content/vorbereitung";
import { landing } from "@/i18n/messages/landing";
import { system } from "@/i18n/messages/system";
import { preparation } from "@/i18n/messages/preparation";
import { getLocale } from "@/i18n/server";

/**
 * Chiffres de la Vorbereitung dérivés du catalogue : la landing ne peut pas
 * annoncer un nombre de leçons que le contenu ne tient pas.
 */
const LESSON_COUNT = LESSONS.length;
const EXERCISE_COUNT = LESSONS.reduce(
  (total, lesson) => total + lesson.exercises.length,
  0,
);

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

/** Landing — même langage visuel que le simulateur : sobre, dense, sans effets. */
export default async function LandingPage() {
  const locale = await getLocale();
  const t = landing[locale];
  const tracks = preparation[locale].tracks;
  const loggedIn = Boolean((await auth().catch(() => null))?.user?.id);
  // « demo=1 » : après l'inscription, droit au tableau de bord, pas aux tarifs.
  const demoHref = loggedIn ? "/dashboard" : "/register?demo=1";
  const demoLabel = loggedIn ? t.toDashboard : t.tryDemo;
  const days = PLAN_PRICES.STUDENT.durationDays;
  return (
    <div className="space-y-12">
      <section className="border-b border-border pb-10 pt-4">
        <p className="text-[12px] uppercase tracking-widest text-muted">
          {t.eyebrow}
        </p>
        <h1 className="mt-3 max-w-2xl text-3xl font-semibold leading-tight">
          {t.title}
        </h1>
        <p className="mt-3 max-w-xl text-[14px] leading-relaxed text-muted">
          {t.intro}
        </p>
        <div className="mt-6 flex flex-col gap-2 sm:flex-row">
          <Link href={demoHref} className={primary}>
            {demoLabel}
          </Link>
          <Link href="#tarifs" className={secondary}>
            {t.seePrices}
          </Link>
        </div>
        {loggedIn ? null : (
          <p className="mt-2 text-[12px] text-muted">{t.demoNote(PLAN_CREDITS.FREE)}</p>
        )}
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

      <section id="tarifs" className="scroll-mt-4">
        <h2 className={heading}>{t.pricesTitle}</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          {(["STUDENT", "PREMIUM"] as const).map((plan) => (
            <Card key={plan} className="flex flex-col p-4">
              <h3 className="text-[14px] font-semibold">{PLAN_PRICES[plan].label}</h3>
              <p className="mt-1">
                <span className="text-2xl font-semibold tabular-nums">
                  {formatAmountFr(PLAN_PRICES[plan].xaf, "XAF")}
                </span>{" "}
                <span className="text-[12px] text-muted">
                  {t.perDays(PLAN_PRICES[plan].durationDays)}
                </span>
              </p>
              <p className="mt-1 flex-1 text-[13px]">{t.creditsIncluded(PLAN_CREDITS[plan])}</p>
              <Link href={`/pricing#plan-${plan}`} className={`mt-3 ${secondary}`}>
                {t.choose}
              </Link>
            </Card>
          ))}
        </div>
        <p className="mt-2 text-[13px] text-muted">
          {t.oneOff}{" "}
          <Link href="/pricing#plan-CENTER" className="underline underline-offset-2">
            {t.centerPrice(formatAmountFr(CENTER_SEAT_PRICE.xaf, "XAF"))}
          </Link>
        </p>

        <h3 className="mt-4 text-[14px] font-semibold">{t.paymentTitle}</h3>
        <ul className="mt-2 flex flex-wrap gap-2 text-[13px]">
          <li className="rounded-sm border border-accent px-3 py-1.5">
            <strong>{t.orange}</strong> · {t.available}
          </li>
          <li className="rounded-sm border border-border px-3 py-1.5 text-muted">
            <strong>{t.mtn}</strong> · {CAMERPAY_MTN_ENABLED ? t.available : t.soon}
          </li>
        </ul>
        <p className="mt-2 text-[12px] text-muted">{t.paymentNote}</p>
      </section>

      <section>
        <h2 className="text-[13px] font-semibold uppercase tracking-wide text-muted">
          {t.whyTitle}
        </h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {t.features.map((feature) => (
            <Card key={feature.title} className="p-4">
              <h3 className="text-[14px] font-semibold">{feature.title}</h3>
              <p className="mt-1.5 text-[13px] leading-relaxed text-muted">
                {feature.text}
              </p>
            </Card>
          ))}
        </div>
      </section>

      <section>
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-[13px] font-semibold uppercase tracking-wide text-muted">
            {t.preparationTitle}
          </h2>
          <span className="text-[12px] text-muted">
            {t.preparationCount(LESSON_COUNT, EXERCISE_COUNT)}
          </span>
        </div>
        <p className="mt-2 max-w-2xl text-[13px] leading-relaxed text-muted">
          {t.preparationIntro}
        </p>
        <div className="mt-3 grid gap-3 sm:grid-cols-3">
          {TRACKS.map((track) => (
            <Link key={track.id} href="/vorbereitung" className="block">
              <Card className="h-full p-4 transition-colors duration-100 hover:bg-surface">
                <h3 className="text-[14px] font-semibold">{tracks[track.id].label}</h3>
                <p className="mt-1.5 text-[13px] leading-relaxed text-muted">
                  {tracks[track.id].description}
                </p>
                <p className="mt-2.5 text-[12px] text-muted">
                  {t.lessons(LESSONS.filter((lesson) => lesson.track === track.id).length)}
                </p>
              </Card>
            </Link>
          ))}
        </div>
      </section>

      <section>
        <h2 className="text-[13px] font-semibold uppercase tracking-wide text-muted">
          {t.howTitle}
        </h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-3">
          {t.steps.map((item, index) => (
            <Card key={item.title} muted className="p-4">
              <span className="font-mono text-[13px] text-muted">
                {index + 1}
              </span>
              <h3 className="mt-1 text-[14px] font-semibold">{item.title}</h3>
              <p className="mt-1.5 text-[13px] leading-relaxed text-muted">
                {item.text}
              </p>
            </Card>
          ))}
        </div>
      </section>

      <section>
        <h2 className={heading}>{t.faqTitle}</h2>
        <div className="mt-2 max-w-2xl">
          {t.faq(PLAN_CREDITS.FREE, days, CAMERPAY_MTN_ENABLED).map((item) => (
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
          <Link href={demoHref} className={primary}>
            {demoLabel}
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
