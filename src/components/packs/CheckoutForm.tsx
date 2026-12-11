"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Card } from "@/components/ui";
import { useLocale } from "@/i18n/LocaleProvider";
import { packs } from "@/i18n/messages/packs";

const inputClass =
  "mt-1 w-full rounded-sm border border-border bg-background px-2.5 py-2 text-[14px]";

/** Choix du moyen de paiement. Le montant n'est jamais envoyé : le serveur le fixe. */
export function CheckoutForm({
  packId,
  asksExamDate,
  defaultPhone,
  camerPayEnabled,
}: {
  packId: string;
  asksExamDate: boolean;
  defaultPhone: string;
  camerPayEnabled: boolean;
}) {
  const t = packs[useLocale()];
  const router = useRouter();
  const [examDate, setExamDate] = useState("");
  const [phone, setPhone] = useState(defaultPhone);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const send = async (url: string, body: Record<string, string>) => {
    setBusy(true);
    setError(null);
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ packId, ...(examDate ? { examDate } : {}), ...body }),
    }).catch(() => null);
    const data = (await response?.json().catch(() => null)) as {
      reference?: string;
      url?: string;
      error?: string;
    } | null;
    if (response?.ok && data?.reference) return router.push(`/orders/${data.reference}`);
    if (response?.ok && data?.url) return window.location.assign(data.url);
    setError(data?.error ?? t.api.network);
    setBusy(false);
  };

  return (
    <div className="space-y-4">
      {asksExamDate ? (
        <label className="block text-[13px]">
          {t.checkout.examDate}
          <input
            type="date"
            value={examDate}
            onChange={(event) => setExamDate(event.target.value)}
            className={inputClass}
          />
        </label>
      ) : null}

      <Card className="p-4">
        <p className="text-[13px] text-muted">{t.checkout.manualText}</p>
        <Button
          variant="primary"
          className="mt-3 w-full"
          disabled={busy}
          onClick={() => void send("/api/orders", {})}
        >
          {busy ? t.checkout.working : t.checkout.manual}
        </Button>
      </Card>

      {camerPayEnabled ? (
        <Card className="p-4">
          <p className="text-[13px] text-muted">{t.checkout.autoText}</p>
          <label className="mt-2 block text-[13px]">
            {t.checkout.phone}
            <input
              type="tel"
              inputMode="tel"
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              className={inputClass}
            />
          </label>
          <Button
            variant="secondary"
            className="mt-3 w-full"
            disabled={busy || phone.trim().length < 6}
            onClick={() => void send("/api/payments/camerpay", { phone })}
          >
            {t.checkout.auto}
          </Button>
        </Card>
      ) : null}

      {error ? (
        <p role="alert" className="text-[13px] text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}
