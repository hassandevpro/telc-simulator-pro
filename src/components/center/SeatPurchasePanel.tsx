"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui";
import { localCameroonDigits } from "@/lib/payments/cameroon-operator";
import { INTL_TAG } from "@/i18n/config";
import { useLocale } from "@/i18n/LocaleProvider";
import { pricing } from "@/i18n/messages/pricing";

/**
 * Achat de sièges de centre : nombre de places, choix « renouveler » /
 * « ajouter » quand des sièges sont déjà actifs, prix et période annoncés par
 * le SERVEUR (/api/center/quote — même calcul que le paiement), puis choix du
 * prestataire. Aucun montant n'est calculé dans le navigateur.
 */

type Provider = "stripe" | "camerpay" | "flutterwave";
type Mode = "renew" | "add";

interface Quote {
  needsMode: boolean;
  activeEnd?: number;
  lastEnd?: number;
  mode?: "NEW" | "RENEW" | "ADD";
  amountXaf?: number;
  amountEur?: number;
  startsAt?: number;
  expiresAt?: number;
  billedDays?: number;
  credits?: number;
  creditsAt?: number;
  creditsDeferred?: boolean;
  blocked?: boolean;
  message?: string;
  providers?: { stripe: boolean; flutterwave: boolean };
  payerPhone?: string;
}

const xaf = (value: number) => `${value.toLocaleString("fr-FR")} FCFA`;
const eur = (value: number) => `${value.toFixed(2).replace(".", ",")} €`;

export function SeatPurchasePanel({ initialSeats = 10 }: { initialSeats?: number }) {
  const locale = useLocale();
  const t = pricing[locale].seats;
  const pay = pricing[locale].checkout;
  // Échéances « sans échéance » (droits historiques, 2099) : dites telles quelles.
  const date = (ms: number) =>
    new Date(ms).getUTCFullYear() >= 2099
      ? t.unlimited
      : new Date(ms).toLocaleDateString(INTL_TAG[locale]);
  const [seats, setSeats] = useState(initialSeats);
  const [mode, setMode] = useState<Mode | null>(null);
  const [loaded, setLoaded] = useState<{ key: string; quote: Quote | null }>({
    key: "",
    quote: null,
  });
  const [busy, setBusy] = useState<Provider | null>(null);
  const [error, setError] = useState<string | null>(null);
  // Saisie du numéro ; null tant que le champ n'a pas été modifié.
  const [typedPhone, setTypedPhone] = useState<string | null>(null);

  const key = `${seats}|${mode ?? ""}`;

  useEffect(() => {
    let cancelled = false;
    const timer = window.setTimeout(async () => {
      const query = new URLSearchParams({ seats: String(seats) });
      if (mode) query.set("mode", mode);
      try {
        const response = await fetch(`/api/center/quote?${query.toString()}`);
        const quote = response.ok ? ((await response.json()) as Quote) : null;
        if (!cancelled) setLoaded({ key, quote });
      } catch {
        if (!cancelled) setLoaded({ key, quote: null });
      }
    }, 250);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [seats, mode, key]);

  const quote = loaded.key === key ? loaded.quote : null;
  const waiting = loaded.key !== key;
  const mustChoose = quote?.needsMode === true && mode === null;
  const canPay =
    Boolean(quote) && !quote?.needsMode && !quote?.blocked && busy === null && !waiting;

  const phone = typedPhone ?? loaded.quote?.payerPhone ?? "";
  // Conservés pendant le recalcul du prix pour que les boutons ne clignotent pas.
  const providers = loaded.quote?.providers;

  const buy = async (provider: Provider) => {
    if (provider === "camerpay" && !localCameroonDigits(phone)) {
      setError(pay.phoneInvalid);
      return;
    }
    setBusy(provider);
    setError(null);
    try {
      const response = await fetch(
        provider === "camerpay" ? "/api/payments/camerpay" : "/api/center/checkout",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(
            provider === "camerpay"
              ? { plan: "CENTER", seats, phone: phone.trim(), ...(mode ? { mode } : {}) }
              : { provider, seats, ...(mode ? { mode } : {}) },
          ),
        },
      );
      if (response.status === 401) {
        window.location.href = "/login?callbackUrl=/pricing";
        return;
      }
      const data = (await response.json().catch(() => null)) as {
        url?: string;
        error?: string;
      } | null;
      if (!response.ok || !data?.url) {
        setError(data?.error ?? pay.failed);
        setBusy(null);
        return;
      }
      window.location.href = data.url;
    } catch {
      setError(pay.network);
      setBusy(null);
    }
  };

  return (
    <div className="space-y-2">
      <label className="block text-[12px] text-muted">
        {t.count}
        <input
          type="number"
          min={1}
          max={500}
          value={seats}
          onChange={(event) => setSeats(Math.max(1, Number(event.target.value) || 1))}
          className="mt-1 w-full border border-border bg-background px-2 py-1.5 text-[13px] text-foreground rounded-sm"
        />
      </label>

      {quote?.needsMode ? (
        <fieldset className="space-y-1.5 rounded-sm border border-border p-2.5">
          <legend className="px-1 text-[12px] text-muted">
            {t.activeUntil(date(quote.activeEnd!))}
          </legend>
          <label className="flex cursor-pointer items-start gap-2 text-[12px]">
            <input
              type="radio"
              name="seat-mode"
              checked={mode === "renew"}
              onChange={() => setMode("renew")}
              className="mt-0.5"
            />
            <span>
              <strong>{t.renewTitle}</strong> — {t.renewText(date(quote.lastEnd!))}
            </span>
          </label>
          <label className="flex cursor-pointer items-start gap-2 text-[12px]">
            <input
              type="radio"
              name="seat-mode"
              checked={mode === "add"}
              onChange={() => setMode("add")}
              className="mt-0.5"
            />
            <span>
              <strong>{t.addTitle}</strong> — {t.addText(date(quote.activeEnd!))}
            </span>
          </label>
        </fieldset>
      ) : null}

      {quote?.blocked ? (
        <p className="rounded-sm border border-border bg-surface p-2.5 text-[12px] text-muted">
          {quote.message}
        </p>
      ) : null}

      {quote && !quote.needsMode && !quote.blocked ? (
        <div className="rounded-sm border border-border bg-surface p-2.5 text-[12px]">
          <p className="text-[14px] font-semibold tabular-nums">
            {xaf(quote.amountXaf!)}{" "}
            <span className="text-[12px] font-normal text-muted">≈ {eur(quote.amountEur!)}</span>
          </p>
          <p className="mt-1 text-muted">
            {quote.mode === "ADD"
              ? t.quoteAdd(seats, date(quote.expiresAt!), quote.billedDays!)
              : quote.mode === "RENEW"
                ? t.quoteRenew(seats, date(quote.startsAt!), date(quote.expiresAt!))
                : t.quoteNew(seats, date(quote.expiresAt!))}{" "}
            {quote.creditsDeferred && quote.creditsAt
              ? t.creditsLater(quote.credits!, date(quote.creditsAt))
              : t.creditsNow(quote.credits!)}
          </p>
        </div>
      ) : null}
      {mustChoose ? <p className="text-[12px] text-muted">{t.choose}</p> : null}
      {waiting && !mustChoose ? <p className="text-[12px] text-muted">{t.computing}</p> : null}

      <label className="block text-[12px] text-muted">
        {pay.phone}
        <input
          type="tel"
          inputMode="tel"
          autoComplete="tel-national"
          value={phone}
          onChange={(event) => setTypedPhone(event.target.value)}
          placeholder="6XXXXXXXX"
          className="mt-1 w-full rounded-sm border border-border bg-background px-2 py-2 text-[16px] text-foreground"
        />
      </label>
      <Button variant="primary" className="w-full" disabled={!canPay} onClick={() => void buy("camerpay")}>
        {busy === "camerpay" ? pay.redirecting : "Orange Money"}
      </Button>
      {providers?.stripe ? (
        <Button variant="secondary" className="w-full" disabled={!canPay} onClick={() => void buy("stripe")}>
          {busy === "stripe" ? pay.redirecting : pay.card}
        </Button>
      ) : null}
      {providers?.flutterwave ? (
        <Button variant="secondary" className="w-full" disabled={!canPay} onClick={() => void buy("flutterwave")}>
          {busy === "flutterwave" ? pay.redirecting : pay.flutterwave}
        </Button>
      ) : null}
      <p className="text-[12px] text-muted">
        {pay.acceptBefore}{" "}
        <Link href="/cgv" className="underline underline-offset-2">{pay.terms}</Link>{" "}
        {pay.and}{" "}
        <Link href="/remboursement" className="underline underline-offset-2">{pay.refund}</Link>.
      </p>
      {error ? <p className="text-[12px] text-danger">{error}</p> : null}
    </div>
  );
}
