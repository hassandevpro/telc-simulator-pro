"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button, Card } from "@/components/ui";
import { STATUS_POLL_INTERVAL_MS, STATUS_POLL_MAX_MS } from "@/config/payments";
import { whatsappLink } from "@/config/contact";
import type { PaymentViewState } from "@/lib/payments/payment-state";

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
      href={whatsappLink(
        `Bonjour, j’ai un problème avec mon paiement TELC Simulator Pro. Référence : ${reference}`,
      )}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex w-full items-center justify-center rounded-sm border border-border bg-background px-3 py-2 text-center text-[13px] font-medium"
    >
      J’ai payé mais rien ne s’affiche (WhatsApp)
    </a>
  );

  return (
    <Card className="space-y-3 p-4">
      <div aria-live="polite" className="space-y-2">
        {state === "waiting" ? (
          <>
            <p className="text-[15px] font-semibold">En attente de votre confirmation</p>
            <p className="text-[13px] text-muted">
              Validez la demande de paiement sur votre téléphone. Cette page se met à jour
              automatiquement. Ne payez pas une deuxième fois.
            </p>
            {stopped ? (
              <p className="text-[13px]">
                La confirmation n’est pas encore arrivée. Si votre compte a été débité, ne payez
                pas à nouveau : vérifiez ci-dessous ou écrivez-nous.
              </p>
            ) : null}
          </>
        ) : state === "success" ? (
          <>
            <p className="text-[15px] font-semibold">Paiement confirmé</p>
            <p className="text-[13px] text-muted">Votre accès est actif. Redirection…</p>
          </>
        ) : state === "failed" ? (
          <>
            <p className="text-[15px] font-semibold text-danger">Paiement non abouti</p>
            <p className="text-[13px] text-muted">
              La transaction a échoué ou a été annulée. Si votre compte a tout de même été
              débité, écrivez-nous avant de réessayer.
            </p>
          </>
        ) : (
          <>
            <p className="text-[15px] font-semibold">Aucune confirmation reçue</p>
            <p className="text-[13px] text-muted">
              Nous n’avons pas reçu la confirmation de ce paiement dans le délai prévu. Si
              votre compte a été débité, ne payez pas à nouveau : écrivez-nous avec la
              référence. Une confirmation tardive reste prise en compte.
            </p>
          </>
        )}
        {offline ? (
          <p className="text-[12px] text-danger">Réseau indisponible, nouvel essai en cours.</p>
        ) : null}
      </div>

      {state === "success" ? (
        <Link
          href={successHref}
          className="inline-flex w-full items-center justify-center rounded-sm bg-accent px-3 py-2 text-[13px] font-medium text-white"
        >
          Accéder à mes examens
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
          Vérifier à nouveau
        </Button>
      ) : null}
      {state === "failed" ? (
        <Link
          href="/pricing"
          className="inline-flex w-full items-center justify-center rounded-sm bg-accent px-3 py-2 text-[13px] font-medium text-white"
        >
          Réessayer
        </Link>
      ) : null}
      {state !== "success" ? help : null}

      <p className="break-all text-[11px] text-muted">Référence : {reference}</p>
    </Card>
  );
}
