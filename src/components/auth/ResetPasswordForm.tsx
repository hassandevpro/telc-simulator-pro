"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button, Card } from "@/components/ui";
import { useLocale } from "@/i18n/LocaleProvider";
import { auth } from "@/i18n/messages/auth";

const inputClass =
  "mt-1 w-full border border-border bg-background px-2.5 py-2 text-[16px] " +
  "rounded-sm focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent";

/**
 * Nouveau mot de passe. Le jeton est dans le fragment de l'adresse (#token=…),
 * que le navigateur n'envoie jamais au serveur : il n'est lu qu'à la
 * validation du formulaire.
 */
export function ResetPasswordForm() {
  const router = useRouter();
  const t = auth[useLocale()];
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    if (password.length < 8) return setError(t.validation.passwordLength);
    if (password !== confirm) return setError(t.validation.mismatch);
    const token = new URLSearchParams(window.location.hash.slice(1)).get("token");
    if (!token) return setError(t.reset.incomplete);
    setBusy(true);
    setError(null);
    try {
      const response = await fetch("/api/auth/password/reset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password }),
      });
      if (response.ok) {
        router.replace("/login?reset=success");
        return;
      }
      const data = (await response.json().catch(() => null)) as { error?: string } | null;
      setError(data?.error ?? t.reset.failed);
    } catch {
      setError(t.network);
    }
    setBusy(false);
  };

  return (
    <Card className="w-full max-w-sm p-6">
      <h1 className="text-base font-semibold">{t.reset.title}</h1>
      <form
        className="mt-3 space-y-3"
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          void submit();
        }}
      >
        <label className="block text-[13px] font-medium">
          {t.reset.password}
          <input
            type="password"
            autoComplete="new-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className={inputClass}
          />
        </label>
        <label className="block text-[13px] font-medium">
          {t.fields.confirm}
          <input
            type="password"
            autoComplete="new-password"
            value={confirm}
            onChange={(event) => setConfirm(event.target.value)}
            className={inputClass}
          />
        </label>
        {error ? (
          <p role="alert" className="text-[12px] text-danger">
            {error}
          </p>
        ) : null}
        <Button type="submit" variant="primary" className="w-full py-2" disabled={busy}>
          {busy ? t.reset.submitting : t.reset.submit}
        </Button>
      </form>
      <p className="mt-4 text-[12px]">
        <Link href="/forgot-password" className="cible text-accent underline underline-offset-2">
          {t.reset.newLink}
        </Link>
      </p>
    </Card>
  );
}
