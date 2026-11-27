"use client";

import { useState } from "react";
import Link from "next/link";
import { Button, Card } from "@/components/ui";

const inputClass =
  "mt-1 w-full border border-border bg-background px-2.5 py-2 text-[16px] " +
  "rounded-sm focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent";

export function ForgotPasswordForm() {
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
      else setError(data?.error ?? "Envoi impossible. Réessayez.");
    } catch {
      setError("Connexion interrompue. Vérifiez votre réseau, puis réessayez.");
    }
    setBusy(false);
  };

  return (
    <Card lang="fr" className="w-full max-w-sm p-6">
      <h1 className="text-base font-semibold">Mot de passe oublié</h1>
      {done ? (
        <p role="status" className="mt-3 text-[13px]">
          {done} Le lien est valable 30 minutes. Pensez à vérifier vos courriers indésirables.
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
            Saisissez votre adresse e-mail : nous vous enverrons un lien pour choisir un nouveau
            mot de passe.
          </p>
          <label className="block text-[13px] font-medium">
            E-mail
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
            {busy ? "Envoi…" : "Envoyer le lien"}
          </Button>
        </form>
      )}
      <p className="mt-4 text-[12px]">
        <Link href="/login" className="text-accent underline underline-offset-2">
          Retour à la connexion
        </Link>
      </p>
    </Card>
  );
}
