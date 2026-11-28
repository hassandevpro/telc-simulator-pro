import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/admin-guard";
import { daysAgo, purchaseFunnel } from "@/lib/funnel";

const PERIODS = [7, 30, 90];
const STATUS: Record<string, string> = {
  SUCCESS: "Réussis",
  PENDING: "En attente",
  FAILED: "Échoués",
};

export default async function AdminFunnelPage({
  searchParams,
}: {
  searchParams: Promise<{ jours?: string }>;
}) {
  if (!(await requireAdmin())) notFound();

  const requested = Number((await searchParams).jours);
  const days = PERIODS.includes(requested) ? requested : 30;
  const data = await purchaseFunnel(daysAgo(days));
  const { signups, demo, initiated, paid } = data.steps;
  const rows = [
    ["Comptes créés", signups],
    ["Ont démarré la démo", demo],
    ["Ont lancé un paiement", initiated],
    ["Ont un paiement réussi", paid],
  ] as const;

  return (
    <section lang="fr">
      <h1 className="text-xl font-semibold">Parcours d’achat</h1>
      <nav className="mt-2 flex gap-3 text-[13px]" aria-label="Période">
        {PERIODS.map((period) => (
          <Link
            key={period}
            href={`/admin/parcours?jours=${period}`}
            aria-current={period === days ? "page" : undefined}
            className={period === days ? "font-semibold" : "text-muted underline"}
          >
            {period} jours
          </Link>
        ))}
      </nav>

      <h2 className="mt-5 text-[15px] font-semibold">
        Comptes créés ces {days} derniers jours
      </h2>
      <table className="mt-2 w-full max-w-xl text-[13px]">
        <thead>
          <tr className="border-b border-border text-left">
            <th className="py-1.5 font-medium">Étape</th>
            <th className="py-1.5 text-right font-medium">Comptes</th>
            <th className="py-1.5 text-right font-medium">Part des inscrits</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(([label, count]) => (
            <tr key={label} className="border-b border-border">
              <td className="py-1.5">{label}</td>
              <td className="py-1.5 text-right tabular-nums">{count}</td>
              <td className="py-1.5 text-right tabular-nums">
                {signups ? `${Math.round((count / signups) * 100)} %` : "—"}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <h2 className="mt-6 text-[15px] font-semibold">
        Paiements lancés pendant la période (tous comptes)
      </h2>
      {data.payments.length === 0 ? (
        <p className="mt-2 text-[13px]">Aucun paiement.</p>
      ) : (
        <ul className="mt-2 text-[13px]">
          {data.payments.map((row) => (
            <li key={`${row.status}-${row.currency}`}>
              {STATUS[row.status] ?? row.status} : {row.count} ·{" "}
              {new Intl.NumberFormat("fr-FR").format(row.amount)} {row.currency}
            </li>
          ))}
        </ul>
      )}
      <p className="mt-2 text-[13px]">Accès accordés à la main : {data.manualGrants}</p>

      <p className="mt-5 max-w-xl text-[12px] text-muted">
        La démo n’est pas obligatoire avant d’acheter : les étapes ne s’emboîtent pas
        forcément. Les visites et l’ouverture de la page de paiement ne sont pas mesurées.
        Un montant « réussi » n’est pas un revenu net (frais et remboursements non déduits).
        Un compte supprimé disparaît de ces chiffres, avec ses paiements.
      </p>
    </section>
  );
}
