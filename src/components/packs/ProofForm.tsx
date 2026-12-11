"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui";
import { useLocale } from "@/i18n/LocaleProvider";
import { packs } from "@/i18n/messages/packs";

const inputClass =
  "mt-1 w-full rounded-sm border border-border bg-background px-2.5 py-2 text-[14px]";

export function ProofForm({
  reference,
  defaultPhone,
  defaultTransaction,
}: {
  reference: string;
  defaultPhone: string;
  defaultTransaction: string;
}) {
  const t = packs[useLocale()];
  const router = useRouter();
  const [phone, setPhone] = useState(defaultPhone);
  const [transactionId, setTransactionId] = useState(defaultTransaction);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError(null);
    const response = await fetch(`/api/orders/${encodeURIComponent(reference)}/proof`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ phone, transactionId }),
    }).catch(() => null);
    if (response?.ok) router.refresh();
    else {
      const data = (await response?.json().catch(() => null)) as { error?: string } | null;
      setError(data?.error ?? t.api.network);
    }
    setBusy(false);
  };

  return (
    <form onSubmit={(event) => void submit(event)} className="space-y-3">
      <label className="block text-[13px]">
        {t.order.phone}
        <input
          type="tel"
          inputMode="tel"
          required
          value={phone}
          onChange={(event) => setPhone(event.target.value)}
          className={inputClass}
        />
      </label>
      <label className="block text-[13px]">
        {t.order.transaction}
        <input
          required
          value={transactionId}
          onChange={(event) => setTransactionId(event.target.value)}
          className={inputClass}
        />
      </label>
      <Button variant="primary" type="submit" className="w-full" disabled={busy}>
        {defaultTransaction ? t.order.update : t.order.submit}
      </Button>
      {error ? (
        <p role="alert" className="text-[13px] text-danger">
          {error}
        </p>
      ) : null}
    </form>
  );
}
