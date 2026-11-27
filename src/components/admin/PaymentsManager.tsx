"use client";

import { useCallback, useEffect, useState } from "react";
import { Button, Card } from "@/components/ui";
import {
  PAYMENT_STATE_LABEL_FR,
  formatAmountFr,
  formatDateFr,
  type PaymentViewState,
} from "@/lib/payments/payment-state";

interface Row {
  providerRef: string;
  providerTxId: string | null;
  provider: string;
  plan: string;
  seats: number | null;
  amount: number;
  currency: string;
  status: string;
  state: PaymentViewState;
  createdAt: string;
  user: {
    email: string;
    name: string;
    plan: string;
    planExpiresAt: string | null;
    credits: number;
  };
  seatPeriod: { seats: number; startsAt: string; expiresAt: string } | null;
  adjustments: {
    direction: string;
    days: number;
    credits: number;
    reason: string;
    createdAt: string;
  }[];
}
interface Listing {
  total: number;
  page: number;
  pageSize: number;
  payments: Row[];
}

const field =
  "mt-1 block w-full border border-border bg-background px-2 py-1.5 text-[16px] text-foreground rounded-sm sm:text-[13px]";
const date = (value: string) => formatDateFr(new Date(value));

/** Support : paiements, et ajustement manuel d'un accès confirmé. */
export function PaymentsManager() {
  const [status, setStatus] = useState("");
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState({ status: "", q: "", page: 1, version: 0 });
  const [listing, setListing] = useState<Listing | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const params = new URLSearchParams({ page: String(search.page) });
    if (search.status) params.set("status", search.status);
    if (search.q) params.set("q", search.q);
    void (async () => {
      try {
        const response = await fetch(`/api/admin/payments?${params.toString()}`);
        if (!response.ok) throw new Error(String(response.status));
        const data = (await response.json()) as Listing;
        if (!cancelled) {
          setListing(data);
          setError(null);
        }
      } catch {
        if (!cancelled) setError("Chargement impossible. Réessayez.");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [search]);

  const applied = useCallback((message: string) => {
    setNotice(message);
    setSearch((current) => ({ ...current, version: current.version + 1 }));
  }, []);

  const pages = listing ? Math.max(1, Math.ceil(listing.total / listing.pageSize)) : 1;

  return (
    <div className="space-y-3">
      <Card muted className="p-3">
        <form
          className="grid gap-2 sm:grid-cols-[12rem_1fr_auto] sm:items-end"
          onSubmit={(event) => {
            event.preventDefault();
            setNotice(null);
            setSearch((current) => ({ status, q: query.trim(), page: 1, version: current.version + 1 }));
          }}
        >
          <label className="text-[12px] text-muted">
            Statut
            <select value={status} onChange={(event) => setStatus(event.target.value)} className={field}>
              <option value="">Tous</option>
              <option value="PENDING">En attente ou expiré</option>
              <option value="SUCCESS">Payé</option>
              <option value="FAILED">Échoué</option>
            </select>
          </label>
          <label className="text-[12px] text-muted">
            Référence ou e-mail
            <input value={query} onChange={(event) => setQuery(event.target.value)} className={field} />
          </label>
          <Button type="submit" variant="primary">
            Rechercher
          </Button>
        </form>
      </Card>

      {error ? <p role="alert" className="text-[13px] text-danger">{error}</p> : null}
      {notice ? <p role="status" className="text-[13px]">{notice}</p> : null}
      {listing ? (
        <p className="text-[12px] text-muted">
          {listing.total} paiement(s) · page {listing.page} sur {pages}
        </p>
      ) : (
        <p className="text-[13px] text-muted">Chargement…</p>
      )}

      {listing?.payments.map((row) => (
        <Card key={row.providerRef} className="space-y-1 p-3 text-[13px] break-words">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <span className="font-medium">
              {row.plan}
              {row.plan === "CENTER" ? ` (${row.seats ?? 0} places)` : ""} ·{" "}
              {formatAmountFr(row.amount, row.currency)}
            </span>
            <span className={row.state === "failed" ? "text-danger" : ""}>
              {PAYMENT_STATE_LABEL_FR[row.state]}
            </span>
          </div>
          <p>
            {row.user.name} · {row.user.email}
          </p>
          <p className="text-[12px] text-muted">
            {row.provider} · {date(row.createdAt)} · réf. {row.providerRef}
            {row.providerTxId ? ` · prestataire ${row.providerTxId}` : ""}
          </p>
          <p className="text-[12px] text-muted">
            Compte : {row.user.plan}
            {row.user.planExpiresAt ? ` jusqu’au ${date(row.user.planExpiresAt)}` : ""} ·{" "}
            {row.user.credits} crédits
            {row.seatPeriod
              ? ` · places du ${date(row.seatPeriod.startsAt)} au ${date(row.seatPeriod.expiresAt)}`
              : ""}
          </p>
          {row.adjustments.map((item) => (
            <p key={item.createdAt} className="text-[12px]">
              {date(item.createdAt)} : {item.direction === "EXTEND" ? "ajout" : "retrait"} de{" "}
              {item.days} jour(s) et {item.credits} crédit(s). Motif : {item.reason}
            </p>
          ))}
          {row.status === "SUCCESS" ? <AdjustForm row={row} onApplied={applied} /> : null}
        </Card>
      ))}

      {listing && pages > 1 ? (
        <div className="flex gap-2">
          <Button
            disabled={listing.page <= 1}
            onClick={() => setSearch((current) => ({ ...current, page: current.page - 1 }))}
          >
            Précédent
          </Button>
          <Button
            disabled={listing.page >= pages}
            onClick={() => setSearch((current) => ({ ...current, page: current.page + 1 }))}
          >
            Suivant
          </Button>
        </div>
      ) : null}
    </div>
  );
}

function AdjustForm({ row, onApplied }: { row: Row; onApplied: (message: string) => void }) {
  const [direction, setDirection] = useState<"EXTEND" | "REVOKE">("EXTEND");
  const [days, setDays] = useState("0");
  const [credits, setCredits] = useState("0");
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  // Un identifiant par saisie : deux envois du même formulaire ne comptent qu'une fois.
  const [requestId, setRequestId] = useState(() => crypto.randomUUID());
  const edit = (set: (value: string) => void) => (value: string) => {
    set(value);
    setRequestId(crypto.randomUUID());
  };

  const submit = async () => {
    const verb = direction === "EXTEND" ? "Ajouter" : "Retirer";
    if (!window.confirm(`${verb} ${Number(days)} jour(s) et ${Number(credits)} crédit(s) à ${row.user.email} ?`)) {
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const response = await fetch("/api/admin/payments/adjust", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          paymentRef: row.providerRef,
          requestId,
          direction,
          days: Number(days),
          credits: Number(credits),
          reason,
        }),
      });
      const data = (await response.json().catch(() => null)) as {
        error?: string;
        days?: number;
        credits?: number;
      } | null;
      if (!response.ok) {
        setError(data?.error ?? "Ajustement impossible.");
      } else {
        setDays("0");
        setCredits("0");
        setReason("");
        setRequestId(crypto.randomUUID());
        onApplied(`Appliqué à ${row.user.email} : ${data?.days} jour(s), ${data?.credits} crédit(s).`);
      }
    } catch {
      setError("Connexion interrompue. Rechargez la liste avant de recommencer.");
    }
    setBusy(false);
  };

  return (
    <details>
      <summary className="cursor-pointer py-2 text-[13px] text-accent">Ajuster l’accès</summary>
      <form
        className="grid gap-2 sm:grid-cols-2"
        onSubmit={(event) => {
          event.preventDefault();
          void submit();
        }}
      >
        <label className="text-[12px] text-muted">
          Action
          <select
            value={direction}
            onChange={(event) => edit((value) => setDirection(value as "EXTEND" | "REVOKE"))(event.target.value)}
            className={field}
          >
            <option value="EXTEND">Prolonger / ajouter</option>
            <option value="REVOKE">Retirer (après remboursement)</option>
          </select>
        </label>
        <label className="text-[12px] text-muted">
          Jours
          <input type="number" min={0} max={3650} value={days} onChange={(event) => edit(setDays)(event.target.value)} className={field} />
        </label>
        <label className="text-[12px] text-muted">
          Crédits
          <input type="number" min={0} max={10000} value={credits} onChange={(event) => edit(setCredits)(event.target.value)} className={field} />
        </label>
        <label className="text-[12px] text-muted">
          Motif (obligatoire)
          <input value={reason} minLength={3} maxLength={500} required onChange={(event) => edit(setReason)(event.target.value)} className={field} />
        </label>
        <p className="text-[12px] text-muted sm:col-span-2">
          Cet écran ne rembourse pas d’argent : le remboursement se fait chez le prestataire de
          paiement. Pour retirer tout un accès, indiquez au moins le nombre de jours restants.
        </p>
        {error ? <p role="alert" className="text-[12px] text-danger sm:col-span-2">{error}</p> : null}
        <Button type="submit" disabled={busy} className="sm:col-span-2">
          {busy ? "En cours…" : "Appliquer"}
        </Button>
      </form>
    </details>
  );
}
