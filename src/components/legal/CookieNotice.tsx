"use client";

import { useSyncExternalStore } from "react";
import Link from "next/link";
import { useLocale } from "@/i18n/LocaleProvider";
import { common } from "@/i18n/messages/common";

/**
 * Information sur les cookies. Le site ne dépose que des éléments nécessaires
 * à son fonctionnement : il n'y a donc rien à accepter ou refuser. Dès qu'un
 * outil de mesure d'audience ou de publicité sera ajouté, ce bandeau devra
 * devenir un vrai recueil de consentement (avec refus).
 */

const KEY = "telc-cookie-notice";
const EVENT = "telc-cookie-notice-change";
// Stockage refusé (navigation privée stricte) : la fermeture vaut pour la page.
let closedInMemory = false;

function seen(): boolean {
  try {
    return closedInMemory || window.localStorage.getItem(KEY) === "1";
  } catch {
    return closedInMemory;
  }
}

function subscribe(onChange: () => void): () => void {
  window.addEventListener(EVENT, onChange);
  return () => window.removeEventListener(EVENT, onChange);
}

function close(): void {
  closedInMemory = true;
  try {
    window.localStorage.setItem(KEY, "1");
  } catch {
    /* rien à conserver */
  }
  window.dispatchEvent(new Event(EVENT));
}

export function CookieNotice() {
  // Côté serveur : considéré comme vu, le bandeau n'apparaît qu'au navigateur.
  const hidden = useSyncExternalStore(subscribe, seen, () => true);
  const t = common[useLocale()].cookies;
  if (hidden) return null;
  return (
    <div
      role="region"
      aria-label="Cookies"
      className="sticky bottom-0 z-10 border-t border-border bg-surface px-4 py-2"
    >
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-3">
        <p className="text-[12px] text-foreground">
          {t.text}{" "}
          <Link href="/confidentialite#cookies" className="text-accent underline underline-offset-2">
            {t.more}
          </Link>
        </p>
        <button
          type="button"
          onClick={close}
          className="shrink-0 rounded-sm border border-border bg-background px-3 py-2 text-[12px] font-medium"
        >
          {t.ok}
        </button>
      </div>
    </div>
  );
}
