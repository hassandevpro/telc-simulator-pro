import type { Metadata } from "next";
import Link from "next/link";
import { Fill, LegalPage, Section } from "@/components/legal/LegalPage";
import { NOT_AFFILIATED_FR } from "@/config/legal";
import { GUARANTEE, PACK_TIERS, formatXaf } from "@/config/packs";

export const metadata: Metadata = {
  description:
    "Conditions d’utilisation et de vente du simulateur : packs, paiement et durée d’accès.",
  alternates: { canonical: "/cgv" },
  title: "Conditions générales d’utilisation et de vente — Passéo",
};

/** CGU / CGV. Les prix, durées et garantie viennent de config/packs.ts. */
export default function TermsPage() {
  return (
    <LegalPage title="Conditions générales d’utilisation et de vente" dated>
      <Section title="1. Le service">
        <p>
          Passéo est un simulateur en ligne d’entraînement à l’examen telc
          Deutsch B1/B2, édité par <Fill field="publisherName" />. Les examens sont en
          allemand. {NOT_AFFILIATED_FR}
        </p>
        <p>
          Les résultats et le pronostic de réussite sont des indications d’entraînement.
          Ils ne remplacent pas un examen officiel, ne délivrent aucun certificat et ne
          garantissent pas la réussite. La partie « Schreiben » n’est pas corrigée
          automatiquement.
        </p>
      </Section>

      <Section title="2. Compte">
        <p>
          Un compte est personnel : ne partagez pas vos identifiants. Les informations
          fournies doivent être exactes. Un compte utilisé de manière frauduleuse, ou pour
          copier et rediffuser le contenu, peut être fermé.
        </p>
        <p>Les sujets, textes et audios ne peuvent pas être copiés ni rediffusés.</p>
      </Section>

      <Section title="3. Packs et prix">
        <ul>
          {PACK_TIERS.map((pack) => (
            <li key={pack.tier}>
              {pack.name} : {formatXaf(pack.priceXaf)} pour {pack.durationDays} jours d’accès
              aux examens publiés du niveau choisi, sans limite de relance.
            </li>
          ))}
        </ul>
        <p>Le prix à payer est affiché avant la confirmation.</p>
      </Section>

      <Section title="4. Paiement et accès">
        <p>
          Le paiement est unique : il n’y a ni abonnement automatique ni prélèvement. Pour
          un transfert Orange Money, l’accès est ouvert après vérification du paiement par
          notre équipe. Pour un paiement CamerPay, il est ouvert lorsque le prestataire
          confirme le paiement au serveur du site.
        </p>
        <ul>
          <li>Un nouveau pack du même niveau ajoute sa durée à un accès encore valable.</li>
          <li>Après la fin du pack, les anciens résultats restent consultables.</li>
          <li>Votre opérateur Mobile Money peut appliquer ses propres frais.</li>
        </ul>
      </Section>

      <Section title="5. Garantie et remboursement">
        <p>
          {GUARANTEE.fr} Voir la page <Link href="/remboursement">Remboursement</Link>, qui
          fait partie de ces conditions.
        </p>
      </Section>

      <Section title="6. Disponibilité">
        <p>
          Une connexion internet est nécessaire. Le service peut être interrompu pour
          maintenance ou en cas de panne d’un prestataire ; aucune disponibilité
          permanente n’est garantie. Le chronomètre d’un examen est tenu par le serveur :
          il continue si vous fermez la page ou perdez la connexion.
        </p>
      </Section>

      <Section title="7. Données personnelles">
        <p>
          Voir la <Link href="/confidentialite">politique de confidentialité</Link>.
        </p>
      </Section>

      <Section title="8. Droit applicable et contact">
        <p>
          Droit applicable et juridiction : <Fill field="applicableLaw" />.
        </p>
        <p>
          Pour toute question ou réclamation : <Link href="/contact">page Contact</Link>.
        </p>
      </Section>
    </LegalPage>
  );
}
