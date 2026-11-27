import Link from "next/link";
import { Button, Card } from "@/components/ui";
import { LESSONS, TRACKS } from "@/content/vorbereitung";
import { landing } from "@/i18n/messages/landing";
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

/** Landing — même langage visuel que le simulateur : sobre, dense, sans effets. */
export default async function LandingPage() {
  const locale = await getLocale();
  const t = landing[locale];
  const tracks = preparation[locale].tracks;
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
        <div className="mt-6 flex flex-wrap gap-2">
          <Link href="/register">
            <Button variant="primary">{t.tryFree}</Button>
          </Link>
          <Link href="/vorbereitung">
            <Button variant="secondary">{t.seePreparation}</Button>
          </Link>
          <Link href="/pricing">
            <Button variant="ghost">{t.pricing}</Button>
          </Link>
        </div>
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

      <section className="pb-4">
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
    </div>
  );
}
