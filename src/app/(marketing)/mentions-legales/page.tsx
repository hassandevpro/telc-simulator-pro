import type { Metadata } from "next";
import Link from "next/link";
import { Fill, LegalPage, Section } from "@/components/legal/LegalPage";
import { NOT_AFFILIATED_FR } from "@/config/legal";
import { WHATSAPP_DISPLAY } from "@/config/contact";

export const metadata: Metadata = {
  description:
    "Éditeur, hébergement et contact du simulateur d’entraînement à l’examen telc.",
  alternates: { canonical: "/mentions-legales" },
  title: "Mentions légales — TELC Simulator Pro",
};

export default function LegalNoticePage() {
  return (
    <LegalPage title="Mentions légales">
      <Section title="Éditeur">
        <ul>
          <li>Nom : <Fill field="publisherName" /></li>
          <li>Forme : <Fill field="legalForm" /></li>
          <li>Immatriculation : <Fill field="registration" /></li>
          <li>Identifiant fiscal : <Fill field="taxId" /></li>
          <li>Adresse : <Fill field="address" /></li>
          <li>Responsable de la publication : <Fill field="publicationDirector" /></li>
          <li>E-mail : <Fill field="contactEmail" /></li>
          <li>WhatsApp : {WHATSAPP_DISPLAY}</li>
        </ul>
      </Section>
      <Section title="Hébergement">
        <ul>
          <li>Site : Vercel (vercel.com)</li>
          <li>Base de données et fichiers : Supabase (supabase.com)</li>
        </ul>
      </Section>
      <Section title="Marque">
        <p>{NOT_AFFILIATED_FR}</p>
      </Section>
      <Section title="Voir aussi">
        <p>
          <Link href="/cgv">Conditions générales</Link> ·{" "}
          <Link href="/confidentialite">Confidentialité</Link>
        </p>
      </Section>
    </LegalPage>
  );
}
