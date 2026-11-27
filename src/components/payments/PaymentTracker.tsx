"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button, Card } from "@/components/ui";
import { STATUS_POLL_INTERVAL_MS, STATUS_POLL_MAX_MS } from "@/config/payments";
import { whatsappLink } from "@/config/contact";
import type { PaymentViewState } from "@/lib/payments/payment-state";
import { useLocale } from "@/i18n/LocaleProvider";
import { account } from "@/i18n/messages/account";

/** Délai avant de quitter la page une fois le paiement confirmé. */
const REDIRECT_AFTER_MS = 2_500;

/**
 * Suivi d'un paiement : interroge le serveur et affiche ce qu'il répond. Ce
 * composant n'active rien et ne décide de rien.
 */
export function PaymentTracker({
  reference,
  initialState,
  successHref,
}: {
  reference: string;
  initialState: PaymentViewState;
  successHref: string;
}) {
  const dictionary = account[useLocale()];
  const t = dictionary.tracker;
  const billingReference = dictionary.billing.reference;
  const router = useRouter();
  const [state, setState] = useState<PaymentViewState>(initialState);
  // L'interrogation automatique s'arrête au bout de quelques minutes pour ne
  // pas consommer indéfiniment les données mobiles.
  const [stopped, setStopped] = useState(false);
  const [round, setRound] = useState(0);
  const [offline, setOffline] = useState(false);

  const check = useCallback(async () => {
    try {
      const response = await fetch(`/api/payments/status?ref=${encodeURIComponent(reference)}`, {
        cache: "no-store",
      });
      if (!response.ok) return setOffline(true);
      const data = (await response.json()) as { state: PaymentViewState };
      setOffline(false);
      setState(data.state);
    } catch {
      setOffline(true);
    }
  }, [reference]);

  const polling = state === "waiting" && !stopped;

  useEffect(() => {
    if (!polling) return;
    const startedAt = Date.now();
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout>;
    // Un appel à la fois : sur réseau lent, ils ne s'empilent pas.
    const loop = async () => {
      await check();
      if (cancelled) return;
      if (Date.now() - startedAt >= STATUS_POLL_MAX_MS) return setStopped(true);
      timer = setTimeout(() => void loop(), STATUS_POLL_INTERVAL_MS);
    };
    timer = setTimeout(() => void loop(), STATUS_POLL_INTERVAL_MS);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [polling, round, check]);

  useEffect(() => {
    if (state !== "success") return;
    const timer = setTimeout(() => router.replace(successHref), REDIRECT_AFTER_MS);
    return () => clearTimeout(timer);
  }, [state, successHref, router]);

  const help = (
    <a
      href={whatsappLink(t.whatsappText(reference))}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex w-full items-center justify-center rounded-sm border border-border bg-background px-3 py-2 text-center text-[13px] font-medium"
    >
      {t.help}
    </a>
  );

  return (
    <Card className="space-y-3 p-4">
      <div aria-live="polite" className="space-y-2">
        {state === "waiting" ? (
          <>
            <p className="text-[15px] font-semibold">{t.waitingTitle}</p>
            <p className="text-[13px] text-muted">
              {t.waitingText}
            </p>
            {stopped ? (
              <p className="text-[13px]">
                {t.stopped}
              </p>
            ) : null}
          </>
        ) : state === "success" ? (
          <>
            <p className="text-[15px] font-semibold">{t.successTitle}</p>
            <p className="text-[13px] text-muted">{t.successText}</p>
          </>
        ) : state === "failed" ? (
          <>
            <p className="text-[15px] font-semibold text-danger">{t.failedTitle}</p>
            <p className="text-[13px] text-muted">
              {t.failedText}
            </p>
          </>
        ) : (
          <>
            <p className="text-[15px] font-semibold">{t.expiredTitle}</p>
            <p className="text-[13px] text-muted">
              {t.expiredText}
            </p>
          </>
        )}
        {offline ? (
          <p className="text-[12px] text-danger">{t.offline}</p>
        ) : null}
      </div>

      {state === "success" ? (
        <Link
          href={successHref}
          className="inline-flex w-full items-center justify-center rounded-sm bg-accent px-3 py-2 text-[13px] font-medium text-white"
        >
          {t.toExams}
        </Link>
      ) : null}
      {(state === "waiting" && stopped) || state === "expired" ? (
        <Button
          variant="primary"
          className="w-full py-2"
          onClick={() => {
            setStopped(false);
            setRound((value) => value + 1);
            void check();
          }}
        >
          {t.checkAgain}
        </Button>
      ) : null}
      {state === "failed" ? (
        <Link
          href="/pricing"
          className="inline-flex w-full items-center justify-center rounded-sm bg-accent px-3 py-2 text-[13px] font-medium text-white"
        >
          {t.retry}
        </Link>
      ) : null}
      {state !== "success" ? help : null}

      <p className="break-all text-[11px] text-muted">{billingReference} {reference}</p>
    </Card>
  );
}
