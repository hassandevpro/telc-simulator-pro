import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/legal/LegalPage";
import { PLAN_CREDITS } from "@/config/credits";
import { NOT_AFFILIATED_FR } from "@/config/legal";
import { CAMERPAY_MTN_ENABLED } from "@/config/payments";
import { PLAN_PRICES } from "@/config/pricing";

export const metadata: Metadata = { title: "Questions fréquentes — TELC Simulator Pro" };

function questions(): { q: string; a: React.ReactNode }[] {
  return [
    {
      q: "Est-ce un site officiel de telc ?",
      a: `Non. ${NOT_AFFILIATED_FR} Le simulateur sert à s’entraîner : il ne délivre aucun certificat.`,
    },
    {
      q: "En quelle langue sont les examens ?",
      a: "En allemand, comme à l’examen telc Deutsch B1/B2.",
    },
    {
      q: "Puis-je essayer sans payer ?",
      a: `Oui. Créez un compte : vous recevez ${PLAN_CREDITS.FREE} crédits pour l’examen de démonstration.`,
    },
    {
      q: "Qu’est-ce qu’un crédit ?",
      a: "1 crédit = 1 examen complet. Il est débité au démarrage du chronomètre, après le test audio et votre confirmation. Refaire un examen déjà remis ne coûte rien (avec un accès valable pour un examen payant).",
    },
    {
      q: "Comment payer ?",
      a: CAMERPAY_MTN_ENABLED
        ? "Avec Orange Money ou MTN MoMo : choisissez une offre, saisissez votre numéro, puis confirmez la demande sur votre téléphone."
        : "Avec Orange Money : choisissez une offre, saisissez votre numéro, puis confirmez la demande sur votre téléphone. MTN MoMo n’est pas encore disponible. D’autres moyens sont proposés sur la page des tarifs lorsqu’ils sont actifs.",
    },
    {
      q: "Est-ce un abonnement automatique ?",
      a: `Non. Chaque paiement est ponctuel et ouvre ${PLAN_PRICES.STUDENT.durationDays} jours d’accès. Rien n’est prélevé ensuite.`,
    },
    {
      q: "J’ai été débité mais mon accès n’est pas actif.",
      a: (
        <>
          Ne payez pas une deuxième fois. Ouvrez « Mes paiements » : la confirmation peut
          prendre un moment. Si rien ne change,{" "}
          <Link href="/contact" className="text-accent underline underline-offset-2">
            contactez-nous
          </Link>{" "}
          avec la référence du paiement.
        </>
      ),
    },
    {
      q: "Ma connexion coupe pendant l’examen. Que se passe-t-il ?",
      a: "Le chronomètre est tenu par le serveur et continue. Reconnectez-vous et reprenez tant qu’il reste du temps. Les réponses déjà enregistrées sont conservées.",
    },
    {
      q: "Puis-je réécouter un audio ?",
      a: "Non : pendant l’examen, chaque audio se joue une seule fois. Testez votre son avant de démarrer.",
    },
    {
      q: "La partie écrite (Schreiben) est-elle corrigée ?",
      a: "Elle n’est pas corrigée automatiquement. Les parties à réponses fermées sont corrigées dès la remise.",
    },
    {
      q: "J’ai oublié mon mot de passe.",
      a: (
        <>
          Utilisez{" "}
          <Link href="/forgot-password" className="text-accent underline underline-offset-2">
            « Mot de passe oublié »
          </Link>
          . Le lien reçu par e-mail est valable 30 minutes.
        </>
      ),
    },
  ];
}

export default function FaqPage() {
  return (
    <LegalPage title="Questions fréquentes">
      {questions().map((item) => (
        <details key={item.q} className="border-b border-border">
          <summary className="cursor-pointer py-3 text-[14px] font-medium">{item.q}</summary>
          <p className="pb-3 text-[14px]">{item.a}</p>
        </details>
      ))}
    </LegalPage>
  );
}
