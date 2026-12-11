"use client";

import { useCallback, useEffect, useState } from "react";
import { Button, Card } from "@/components/ui";
import { formatXaf } from "@/config/packs";

interface AdminOrder {
  id: string;
  reference: string;
  amountXaf: number;
  status: string;
  paymentMethod: string;
  payerPhone: string | null;
  paymentReference: string | null;
  proofSubmittedAt: string | null;
  examDate: string | null;
  createdAt: string;
  user: { name: string; email: string; phone: string | null };
  pack: { name: string; level: string };
  entitlement: { expiresAt: string; revoked: boolean } | null;
}

const FILTERS = [
  ["pending", "En attente"],
  ["paid", "Payées"],
  ["rejected", "Rejetées"],
  ["refunded", "Remboursées"],
  ["", "Toutes"],
] as const;

type Action = "validate" | "reject" | "refund";

const CONFIRM: Record<Action, (order: AdminOrder) => string> = {
  validate: (o) =>
    `Avez-vous bien REÇU ${formatXaf(o.amountXaf)} (transaction ${o.paymentReference ?? "non renseignée"}) ? L’accès sera ouvert.`,
  reject: (o) => `Rejeter la commande ${o.reference} ?`,
  refund: (o) =>
    `Marquer ${o.reference} comme remboursée et COUPER l’accès ? Faites le transfert vous-même.`,
};

const date = (value: string | null) =>
  value ? new Date(value).toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" }) : "—";

export function OrdersManager() {
  const [filter, setFilter] = useState("pending");
  const [orders, setOrders] = useState<AdminOrder[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const response = await fetch(`/api/admin/orders?status=${filter}`).catch(() => null);
    if (!response?.ok) {
      setError("Chargement impossible.");
      return;
    }
    setOrders(((await response.json()) as { orders: AdminOrder[] }).orders);
  }, [filter]);

  useEffect(() => {
    void Promise.resolve().then(load);
  }, [load]);

  const decide = async (order: AdminOrder, action: Action) => {
    if (!window.confirm(CONFIRM[action](order))) return;
    setBusy(true);
    setError(null);
    const response = await fetch("/api/admin/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderId: order.id, action }),
    }).catch(() => null);
    if (!response?.ok) {
      const data = (await response?.json().catch(() => null)) as { error?: string } | null;
      setError(data?.error ?? "Réseau indisponible.");
    }
    await load();
    setBusy(false);
  };

  return (
    <section>
      <h1 className="text-xl font-semibold">Commandes</h1>
      <div className="mt-3 flex flex-wrap gap-2">
        {FILTERS.map(([value, label]) => (
          <Button
            key={value}
            variant={filter === value ? "primary" : "secondary"}
            onClick={() => {
              setOrders(null);
              setFilter(value);
            }}
          >
            {label}
          </Button>
        ))}
      </div>
      {error ? (
        <p role="alert" className="mt-3 text-[13px] text-danger">
          {error}
        </p>
      ) : null}
      {orders === null ? <p className="mt-4 text-[13px] text-muted">Chargement…</p> : null}
      {orders?.length === 0 ? <p className="mt-4 text-[13px] text-muted">Aucune commande.</p> : null}
      <ul className="mt-4 space-y-2">
        {orders?.map((order) => (
          <li key={order.id}>
            <Card className="p-3 text-[13px]">
              <p className="font-medium">
                <span className="font-mono">{order.reference}</span> · {order.pack.name}{" "}
                {order.pack.level} · {formatXaf(order.amountXaf)}
              </p>
              <p>
                {order.user.name} · {order.user.email} · {order.user.phone ?? "sans téléphone"}
              </p>
              <p>
                Moyen : {order.paymentMethod} · Payeur : {order.payerPhone ?? "—"} · ID
                transaction : <strong className="font-mono">{order.paymentReference ?? "—"}</strong>
              </p>
              <p className="text-muted">
                Créée {date(order.createdAt)} · Preuve {date(order.proofSubmittedAt)}
                {order.examDate ? ` · Examen le ${order.examDate.slice(0, 10)}` : ""}
                {order.entitlement
                  ? ` · Accès ${order.entitlement.revoked ? "coupé" : `jusqu’au ${date(order.entitlement.expiresAt)}`}`
                  : ""}
                {" · "}
                {order.status}
              </p>
              <div className="mt-2 flex gap-2">
                {order.status === "pending" || order.status === "rejected" ? (
                  <Button variant="primary" disabled={busy} onClick={() => void decide(order, "validate")}>
                    Valider
                  </Button>
                ) : null}
                {order.status === "pending" ? (
                  <Button variant="secondary" disabled={busy} onClick={() => void decide(order, "reject")}>
                    Rejeter
                  </Button>
                ) : null}
                {order.status === "paid" ? (
                  <Button variant="secondary" disabled={busy} onClick={() => void decide(order, "refund")}>
                    Rembourser
                  </Button>
                ) : null}
              </div>
            </Card>
          </li>
        ))}
      </ul>
    </section>
  );
}
