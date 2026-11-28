import type { Metadata } from "next";
import Link from "next/link";
import { Fill, LegalPage, Section } from "@/components/legal/LegalPage";
import { WHATSAPP_DISPLAY, whatsappLink } from "@/config/contact";
import { LEGAL_INFO } from "@/config/legal";

export const metadata: Metadata = {
  title: "Contact — TELC Simulator Pro",
  description: "Une question sur un paiement, un compte ou un examen ? Écrivez-nous sur WhatsApp.",
  alternates: { canonical: "/contact" },
};

export default function ContactPage() {
  const email = LEGAL_INFO.contactEmail?.trim();
  return (
    <LegalPage title="Contact">
      <Section title="WhatsApp">
        <p>Question sur un paiement, un compte, un examen ou une offre Centre.</p>
        <a
          href={whatsappLink("Bonjour, j’ai une question sur TELC Simulator Pro.")}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex w-full items-center justify-center rounded-sm border border-accent px-3 py-2.5 text-[14px] font-medium sm:w-auto"
        >
          Écrire sur WhatsApp : {WHATSAPP_DISPLAY}
        </a>
      </Section>
      <Section title="E-mail">
        <p>
          {email ? <a href={`mailto:${email}`}>{email}</a> : <Fill field="contactEmail" />}
        </p>
      </Section>
      <Section title="Pour aller plus vite">
        <ul>
          <li>Indiquez l’adresse e-mail de votre compte.</li>
          <li>Pour un paiement : la référence affichée dans « Mes paiements ».</li>
          <li>N’envoyez jamais de mot de passe ni de code secret Mobile Money.</li>
        </ul>
        <p>
          La réponse à votre question est peut-être dans la <Link href="/faq">FAQ</Link>.
        </p>
      </Section>
    </LegalPage>
  );
}
