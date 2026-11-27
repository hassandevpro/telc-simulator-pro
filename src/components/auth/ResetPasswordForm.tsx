"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button, Card } from "@/components/ui";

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
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    if (password.length < 8) return setError("8 caractères minimum.");
    if (password !== confirm) return setError("Les deux mots de passe sont différents.");
    const token = new URLSearchParams(window.location.hash.slice(1)).get("token");
    if (!token) return setError("Lien incomplet. Ouvrez le lien reçu par e-mail.");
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
      setError(data?.error ?? "Réinitialisation impossible. Réessayez.");
    } catch {
      setError("Connexion interrompue. Vérifiez votre réseau, puis réessayez.");
    }
    setBusy(false);
  };

  return (
    <Card lang="fr" className="w-full max-w-sm p-6">
      <h1 className="text-base font-semibold">Nouveau mot de passe</h1>
      <form
        className="mt-3 space-y-3"
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          void submit();
        }}
      >
        <label className="block text-[13px] font-medium">
          Nouveau mot de passe (8 caractères minimum)
          <input
            type="password"
            autoComplete="new-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className={inputClass}
          />
        </label>
        <label className="block text-[13px] font-medium">
          Confirmez le mot de passe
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
          {busy ? "Enregistrement…" : "Enregistrer"}
        </Button>
      </form>
      <p className="mt-4 text-[12px]">
        <Link href="/forgot-password" className="text-accent underline underline-offset-2">
          Demander un nouveau lien
        </Link>
      </p>
    </Card>
  );
}
