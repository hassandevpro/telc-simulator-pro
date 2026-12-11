import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage, Section } from "@/components/legal/LegalPage";
import { GUARANTEE } from "@/config/packs";

export const metadata: Metadata = {
  description: "Garantie 7 jours : conditions et façon de demander un remboursement.",
  alternates: { canonical: "/remboursement" },
  title: "Remboursement — Passéo",
};

export default function RefundPage() {
  return (
    <LegalPage title="Remboursement" dated>
      <Section title={`Garantie ${GUARANTEE.days} jours`}>
        <p>{GUARANTEE.fr}</p>
        <p>
          Le remboursement n’est pas automatique : <Link href="/contact">contactez-nous</Link>{" "}
          avec votre référence de commande. Il est envoyé sur le numéro qui a payé. Une
          commande remboursée coupe immédiatement l’accès correspondant.
        </p>
      </Section>

      <Section title="Débité sans accès, ou débité deux fois">
        <p>
          Ne payez pas une nouvelle fois. Ouvrez « Mes commandes », notez la référence,
          puis <Link href="/contact">contactez-nous</Link> avec cette référence, la date,
          le montant et le SMS de votre opérateur. Ne nous envoyez jamais votre code secret
          Mobile Money.
        </p>
      </Section>
    </LegalPage>
  );
}
