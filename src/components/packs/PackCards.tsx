import Link from "next/link";
import { Card } from "@/components/ui";
import {
  GUARANTEE,
  INDEPENDENCE_NOTICE,
  LEVELS,
  PACKS,
  formatXaf,
  type PackLevel,
} from "@/config/packs";
import type { Locale } from "@/i18n/config";
import { packs } from "@/i18n/messages/packs";

/**
 * Cartes des packs, avec sélecteur de niveau. Tout vient de config/packs.ts :
 * une fonctionnalité `available: false` est marquée « à venir », jamais cochée.
 */
export function PackCards({
  level,
  locale,
  loggedIn,
}: {
  level: PackLevel;
  locale: Locale;
  loggedIn: boolean;
}) {
  const t = packs[locale];
  const onSale = LEVELS.some((entry) => entry.level === level && entry.available);

  return (
    <div id="packs">
      <nav aria-label={t.level} className="flex items-center gap-2 text-[13px]">
        <span className="text-muted">{t.level}</span>
        {LEVELS.map((entry) => (
          <Link
            key={entry.level}
            href={`/packs?level=${entry.level}`}
            aria-current={entry.level === level ? "true" : undefined}
            className={`rounded-sm border px-4 py-2 font-medium ${
              entry.level === level ? "border-accent bg-accent text-white" : "border-border"
            }`}
          >
            {entry.level}
            {entry.available ? "" : ` · ${t.soon}`}
          </Link>
        ))}
      </nav>

      {!onSale ? <p className="mt-3 text-[13px] text-muted">{t.soonText(level)}</p> : null}

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        {PACKS.filter((pack) => pack.level === level).map((pack) => (
          <Card
            key={pack.id}
            className={`flex flex-col p-5 ${pack.recommended ? "border-accent" : ""}`}
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-semibold">
                {pack.name} {pack.level}
              </h2>
              {pack.recommended ? (
                <span className="rounded-sm bg-accent px-2 py-0.5 text-[11px] font-medium text-white">
                  {t.recommended}
                </span>
              ) : null}
            </div>
            <p className="mt-2 text-2xl font-semibold tabular-nums">{formatXaf(pack.priceXaf)}</p>
            <p className="text-[12px] text-muted">
              {t.oneTime} · {t.duration(pack.durationDays)}
            </p>
            <ul className="mt-4 flex-1 space-y-2 text-[13px]">
              {pack.features.map((feature) => (
                <li key={feature.fr} className={feature.available ? "" : "text-muted"}>
                  {feature.available ? "✓ " : `${t.upcoming} : `}
                  {feature[locale]}
                </li>
              ))}
            </ul>
            {pack.onSale ? (
              <Link
                href={loggedIn ? `/checkout/${pack.id}` : `/register?pack=${pack.id}`}
                className="mt-5 block rounded-sm bg-accent px-3 py-3 text-center text-[14px] font-medium text-white"
              >
                {t.choose(pack.name)}
              </Link>
            ) : (
              <span className="mt-5 block rounded-sm border border-border px-3 py-3 text-center text-[14px] text-muted">
                {t.soon}
              </span>
            )}
          </Card>
        ))}
      </div>

      <p className="mt-4 text-[13px]">{GUARANTEE[locale]}</p>
      <p className="mt-2 text-[12px] text-muted">{INDEPENDENCE_NOTICE[locale]}</p>
    </div>
  );
}
