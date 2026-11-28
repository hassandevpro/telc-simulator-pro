import type { Metadata } from "next";
import Link from "next/link";
import { Fill, LegalPage, Section } from "@/components/legal/LegalPage";
import { CENTER_CREDITS_PER_SEAT, PLAN_CREDITS } from "@/config/credits";
import { NOT_AFFILIATED_FR } from "@/config/legal";
import { CENTER_SEAT_PRICE, PLAN_PRICES } from "@/config/pricing";
import { formatAmountFr } from "@/lib/payments/payment-state";

export const metadata: Metadata = {
  description:
    "Conditions d’utilisation et de vente du simulateur : offres, paiement, crédits et durée d’accès.",
  alternates: { canonical: "/cgv" },
  title: "Conditions générales d’utilisation et de vente — TELC Simulator Pro",
};

/** CGU / CGV. Les prix, durées et crédits viennent de la configuration. */
export default function TermsPage() {
  const { STUDENT, PREMIUM } = PLAN_PRICES;
  return (
    <LegalPage title="Conditions générales d’utilisation et de vente" dated>
      <Section title="1. Le service">
        <p>
          TELC Simulator Pro est un simulateur en ligne d’entraînement à l’examen telc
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

      <Section title="3. Offres et prix">
        <ul>
          <li>
            Gratuit : l’examen de démonstration, avec {PLAN_CREDITS.FREE} crédits à la
            création du compte.
          </li>
          <li>
            Student : {formatAmountFr(STUDENT.xaf, "XAF")} pour {STUDENT.durationDays}{" "}
            jours d’accès aux examens publiés, avec {PLAN_CREDITS.STUDENT} crédits.
          </li>
          <li>
            Premium : {formatAmountFr(PREMIUM.xaf, "XAF")} pour {PREMIUM.durationDays}{" "}
            jours d’accès aux examens publiés, avec {PLAN_CREDITS.PREMIUM} crédits.
          </li>
          <li>
            Centre : {formatAmountFr(CENTER_SEAT_PRICE.xaf, "XAF")} par place pour{" "}
            {CENTER_SEAT_PRICE.durationDays} jours. Chaque place ajoute{" "}
            {CENTER_CREDITS_PER_SEAT} crédits à une réserve commune du centre. Des places
            ajoutées en cours de période sont facturées au prorata des jours restants.
          </li>
        </ul>
        <p>
          Le prix à payer est affiché avant la confirmation. Pour un paiement par carte en
          euros, le montant en euros est affiché par le prestataire de paiement.
        </p>
      </Section>

      <Section title="4. Paiement et accès">
        <p>
          Le paiement est ponctuel : il n’y a ni abonnement automatique ni prélèvement.
          L’accès est activé lorsque le prestataire de paiement confirme le paiement au
          serveur du site. Fermer ou rouvrir la page de retour ne change rien à
          l’activation.
        </p>
        <ul>
          <li>Un nouvel achat prolonge un accès encore valable et ajoute ses crédits.</li>
          <li>L’offre Student ne peut pas être achetée pendant un accès Premium en cours.</li>
          <li>
            Si un paiement Student est confirmé alors qu’un accès Premium est actif, sa
            valeur est convertie en jours Premium, au prorata des prix.
          </li>
          <li>
            Votre opérateur Mobile Money ou votre banque peut appliquer ses propres frais.
          </li>
        </ul>
      </Section>

      <Section title="5. Crédits">
        <p>
          1 crédit = 1 examen complet. Les conditions d’utilisation, de restitution et de
          remboursement sont décrites sur la page{" "}
          <Link href="/remboursement">Remboursement et crédits</Link>, qui fait partie de
          ces conditions.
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
