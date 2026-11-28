"use client"; // Une frontière d'erreur est un composant client.

import { useEffect } from "react";
import Link from "next/link";
import { Button } from "@/components/ui";
import { useLocale } from "@/i18n/LocaleProvider";
import { system } from "@/i18n/messages/system";

/** Erreur inattendue : jamais de message technique à l'écran. */
export default function ErrorPage({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  const t = system[useLocale()].error;
  // Empreinte attribuée par Next : elle permet de retrouver la trace serveur.
  const digest = (error as { digest?: unknown } | null)?.digest;

  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="tactile mx-auto max-w-md px-4 py-16">
      <h1 className="text-xl font-semibold">{t.title}</h1>
      <p className="mt-2 text-[14px] text-muted">{t.text}</p>
      <p className="mt-2 text-[14px] text-muted">{t.payment}</p>
      <div className="mt-6 flex flex-wrap items-center gap-4">
        <Button variant="primary" onClick={() => retry()}>
          {t.retry}
        </Button>
        <Link href="/" className="cible text-[14px] text-accent underline underline-offset-2">
          {t.home}
        </Link>
      </div>
      {typeof digest === "string" ? (
        <p className="mt-6 break-all text-[12px] text-muted">
          {t.reference} {digest}
        </p>
      ) : null}
    </main>
  );
}
