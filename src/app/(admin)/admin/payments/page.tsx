import { notFound } from "next/navigation";
import { PaymentsManager } from "@/components/admin";
import { requireAdmin } from "@/lib/admin-guard";

/** Support : paiements, prolongation et retrait manuels d'un accès. */
export default async function AdminPaymentsPage() {
  if (!(await requireAdmin())) notFound();
  return (
    <section lang="fr">
      <h1 className="text-xl font-semibold">Paiements</h1>
      <p className="mt-1 max-w-2xl text-[13px] text-muted">
        Un remboursement fait chez le prestataire ne retire rien automatiquement :
        ajustez l’accès ici. Un paiement en attente ne peut pas être activé à la main ;
        seule la confirmation du prestataire l’active. Chaque ajustement est journalisé.
      </p>
      <div className="mt-4">
        <PaymentsManager />
      </div>
    </section>
  );
}
