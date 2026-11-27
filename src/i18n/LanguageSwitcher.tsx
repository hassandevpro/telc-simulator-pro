"use client";

import { useRouter } from "next/navigation";
import { LOCALES, LOCALE_COOKIE, type Locale } from "./config";
import { useLocale } from "./LocaleProvider";

const NAMES: Record<Locale, string> = { fr: "Français", de: "Deutsch" };

function remember(locale: Locale): void {
  document.cookie = `${LOCALE_COOKIE}=${locale}; path=/; max-age=31536000; SameSite=Lax`;
}

/** Sélecteur FR / DE. */
export function LanguageSwitcher({ className = "" }: { className?: string }) {
  const current = useLocale();
  const router = useRouter();
  return (
    <div role="group" aria-label="Langue / Sprache" className={`inline-flex ${className}`}>
      {LOCALES.map((locale) => (
        <button
          key={locale}
          type="button"
          lang={locale}
          aria-label={NAMES[locale]}
          aria-pressed={locale === current}
          onClick={() => {
            remember(locale);
            router.refresh();
          }}
          className={
            "min-h-9 min-w-10 border px-2 text-[12px] uppercase first:rounded-l-sm last:-ml-px last:rounded-r-sm " +
            (locale === current
              ? "border-foreground bg-foreground text-background"
              : "border-border bg-background text-muted")
          }
        >
          {locale}
        </button>
      ))}
    </div>
  );
}
