"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui";
import { PLAN_CREDITS } from "@/config/credits";

type PaidPlan = "STUDENT" | "PREMIUM";

const field = "mt-1 block w-full rounded-sm border border-border bg-background px-2 py-1.5";

/** Accorder ou retirer une offre à la main : durée, crédits et motif exigés. */
export function AccessForm({
  userId,
  hasPlan,
  onDone,
}: {
  userId: string;
  hasPlan: boolean;
  onDone: () => void;
}) {
  const [plan, setPlan] = useState<PaidPlan>("STUDENT");
  const [days, setDays] = useState(30);
  const [credits, setCredits] = useState<number>(PLAN_CREDITS.STUDENT);
  const [reason, setReason] = useState("");
  // Un par ouverture du formulaire : un double envoi ne s'applique qu'une fois.
  const [requestId] = useState(() => crypto.randomUUID());
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const send = async (change: Record<string, unknown>) => {
    if (reason.trim().length < 3) {
      setError("Indiquez un motif (3 caractères au moins).");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const response = await fetch(`/api/admin/users/${userId}/access`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...change, requestId, reason }),
      });
      if (response.ok) {
        onDone();
        return;
      }
      const data = (await response.json().catch(() => null)) as { error?: string } | null;
      setError(data?.error ?? "L’opération a échoué.");
    } catch {
      setError("Réseau indisponible. Réessayez.");
    }
    setBusy(false);
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    void send({ action: "grant", plan, days, credits });
  };

  return (
    <form lang="fr" onSubmit={submit} className="grid w-full gap-2 sm:grid-cols-3">
      <label>
        Offre
        <select
          className={field}
          value={plan}
          onChange={(event) => {
            const next = event.target.value as PaidPlan;
            setPlan(next);
            setCredits(PLAN_CREDITS[next]);
          }}
        >
          <option value="STUDENT">Student</option>
          <option value="PREMIUM">Premium</option>
        </select>
      </label>
      <label>
        Jours ajoutés
        <input
          className={field}
          type="number"
          min={1}
          max={3650}
          required
          value={days}
          onChange={(event) => setDays(Number(event.target.value))}
        />
      </label>
      <label>
        Crédits ajoutés
        <input
          className={field}
          type="number"
          min={0}
          max={10000}
          required
          value={credits}
          onChange={(event) => setCredits(Number(event.target.value))}
        />
      </label>
      <label className="sm:col-span-3">
        Motif (ex. : paiement reçu par WhatsApp, référence)
        <input
          className={field}
          maxLength={500}
          value={reason}
          onChange={(event) => setReason(event.target.value)}
        />
      </label>
      {error ? <p role="alert" className="text-danger sm:col-span-3">{error}</p> : null}
      <div className="flex flex-wrap gap-2 sm:col-span-3">
        <Button type="submit" variant="primary" disabled={busy}>
          Accorder l’accès
        </Button>
        {hasPlan ? (
          <Button
            type="button"
            variant="danger"
            disabled={busy}
            onClick={() => {
              if (window.confirm("Retirer l’offre de ce compte ? Les crédits sont conservés.")) {
                void send({ action: "remove" });
              }
            }}
          >
            Retirer l’offre
          </Button>
        ) : null}
      </div>
    </form>
  );
}
