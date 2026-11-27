"use client";

import { useState } from "react";
import Link from "next/link";
import { Button, Card } from "@/components/ui";
import { useLocale } from "@/i18n/LocaleProvider";
import { auth } from "@/i18n/messages/auth";

const inputClass =
  "mt-1 w-full border border-border bg-background px-2.5 py-2 text-[16px] " +
  "rounded-sm focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent";

export function ForgotPasswordForm() {
  const t = auth[useLocale()];
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    setBusy(true);
    setError(null);
    try {
      const response = await fetch("/api/auth/password/forgot", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim() }),
      });
      const data = (await response.json().catch(() => null)) as {
        message?: string;
        error?: string;
      } | null;
      if (response.ok && data?.message) setDone(data.message);
      else setError(data?.error ?? t.forgot.failed);
    } catch {
      setError(t.network);
    }
    setBusy(false);
  };

  return (
    <Card className="w-full max-w-sm p-6">
      <h1 className="text-base font-semibold">{t.forgot.title}</h1>
      {done ? (
        <p role="status" className="mt-3 text-[13px]">
          {done} {t.forgot.after}
        </p>
      ) : (
        <form
          className="mt-3 space-y-3"
          onSubmit={(event) => {
            event.preventDefault();
            void submit();
          }}
        >
          <p className="text-[13px] text-muted">
            {t.forgot.intro}
          </p>
          <label className="block text-[13px] font-medium">
            {t.fields.email}
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className={inputClass}
            />
          </label>
          {error ? (
            <p role="alert" className="text-[12px] text-danger">
              {error}
            </p>
          ) : null}
          <Button type="submit" variant="primary" className="w-full py-2" disabled={busy}>
            {busy ? t.forgot.submitting : t.forgot.submit}
          </Button>
        </form>
      )}
      <p className="mt-4 text-[12px]">
        <Link href="/login" className="cible text-accent underline underline-offset-2">
          {t.forgot.back}
        </Link>
      </p>
    </Card>
  );
}
