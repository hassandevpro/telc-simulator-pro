import type { Metadata } from "next";
import Link from "next/link";
import { Fill, LegalPage, Section } from "@/components/legal/LegalPage";
import { PLAN_CREDITS } from "@/config/credits";
import { PLAN_PRICES } from "@/config/pricing";

export const metadata: Metadata = {
  description:
    "Quand un crédit est utilisé, dans quels cas il est restitué et comment demander un remboursement.",
  alternates: { canonical: "/remboursement" },
  title: "Remboursement et crédits — TELC Simulator Pro",
};

/**
 * Doit rester le reflet du code : débit au démarrage (lib/session-lifecycle),
 * restitution manuelle (lib/credit-refund), durée (config/pricing).
 */
export default function RefundPage() {
  return (
    <LegalPage title="Remboursement et crédits" dated>
      <Section title="Quand un crédit est-il utilisé ?">
        <ul>
          <li>1 crédit = 1 examen complet, y compris l’examen de démonstration.</li>
          <li>
            Le crédit est débité au démarrage du chronomètre, après le test audio et votre
            confirmation. Avant cela, rien n’est débité.
          </li>
          <li>
            Refaire un examen que vous avez déjà terminé et remis ne coûte pas de crédit.
            Pour un examen payant, il faut un accès encore valable.
          </li>
          <li>
            Dans un centre, les crédits sont pris dans la réserve commune du centre.
          </li>
        </ul>
      </Section>

      <Section title="Un crédit utilisé n’est pas remboursable">
        <p>
          Le contenu de l’examen est visible dès le démarrage. Un examen démarré puis
          abandonné, non remis ou arrivé à la fin du temps reste donc décompté.
        </p>
        <p>
          En cas de panne technique ou de démarrage par erreur, contactez-nous. Après
          vérification, un administrateur peut rendre le crédit : ce n’est pas
          automatique, et un même examen n’est restitué qu’une fois. L’examen concerné est
          alors fermé. Contactez-nous avant de supprimer cette tentative.
        </p>
      </Section>

      <Section title="Durée de l’accès">
        <p>
          Un achat Student ou Premium ouvre l’accès pendant{" "}
          {PLAN_PRICES.STUDENT.durationDays} jours ({PLAN_CREDITS.STUDENT} crédits avec
          Student, {PLAN_CREDITS.PREMIUM} avec Premium). Les crédits non utilisés restent
          sur le compte après cette durée, mais les examens payants demandent un accès
          valable : ces crédits servent à nouveau après un nouvel achat, ou sur l’examen
          de démonstration.
        </p>
      </Section>

      <Section title="Remboursement en argent">
        <p>
          Aucun remboursement n’est déclenché automatiquement. Conditions :{" "}
          <Fill field="moneyRefundPolicy" />.
        </p>
        <p>
          Lorsqu’un paiement est remboursé, l’accès et les crédits correspondants peuvent
          être retirés.
        </p>
      </Section>

      <Section title="Débité sans accès, ou débité deux fois">
        <p>
          Ne payez pas une nouvelle fois. Ouvrez « Mes paiements », notez la référence du
          paiement, puis <Link href="/contact">contactez-nous</Link> avec cette référence,
          la date, le montant et le SMS de votre opérateur. Ne nous envoyez jamais votre
          code secret Mobile Money.
        </p>
      </Section>
    </LegalPage>
  );
}
