import type { Metadata } from "next";
import Link from "next/link";
import { Fill, LegalPage, Section } from "@/components/legal/LegalPage";

export const metadata: Metadata = {
  description:
    "Données collectées, usage, prestataires, cookies et droits des utilisateurs du simulateur.",
  alternates: { canonical: "/confidentialite" },
  title: "Politique de confidentialité — TELC Simulator Pro",
};

/**
 * Inventaire tiré du code : prisma/schema.prisma, routes de paiement,
 * lib/email, lib/rate-limit-shared, stockage du navigateur. Tout nouveau
 * prestataire ou traceur doit être ajouté ici.
 */
export default function PrivacyPage() {
  return (
    <LegalPage title="Politique de confidentialité" dated>
      <Section title="Responsable du traitement">
        <p>
          <Fill field="publisherName" />, <Fill field="address" />. Contact :{" "}
          <Link href="/contact">page Contact</Link>.
        </p>
      </Section>

      <Section title="Données enregistrées">
        <ul>
          <li>
            Compte : nom, adresse e-mail, numéro de téléphone, mot de passe conservé
            uniquement sous forme hachée. Avec Google : le nom et l’adresse e-mail
            transmis par Google.
          </li>
          <li>
            Entraînement : examens démarrés, réponses (y compris les textes écrits),
            résultats, progression dans la préparation, solde de crédits.
          </li>
          <li>
            Paiements : référence, prestataire, offre, montant, devise, état et date. Le
            site ne reçoit ni votre code secret Mobile Money ni votre numéro de carte.
          </li>
          <li>
            Sécurité : votre adresse IP et votre adresse e-mail servent à limiter les
            tentatives répétées. Les journaux techniques de l’hébergeur peuvent contenir
            des informations de connexion.
          </li>
        </ul>
        <p>
          Elles servent à faire fonctionner le compte et les examens, à traiter les
          paiements, à envoyer les e-mails nécessaires (vérification, mot de passe, reçu),
          à vous rappeler par e-mail ou WhatsApp la fin d’un accès payant, à protéger le service et à répondre à vos demandes. Le site n’affiche pas de
          publicité et n’utilise pas d’outil de mesure d’audience.
        </p>
      </Section>

      <Section title="Qui reçoit des données ?">
        <ul>
          <li>Vercel : hébergement du site.</li>
          <li>
            Supabase : base de données et fichiers audio (<Fill field="databaseRegion" />).
          </li>
          <li>CamerPay et votre opérateur Mobile Money : numéro de paiement, montant, référence.</li>
          <li>Stripe (carte) : adresse e-mail et informations du paiement, s’il est choisi.</li>
          <li>
            Flutterwave (autres pays d’Afrique) : nom, adresse e-mail et informations du
            paiement, s’il est choisi.
          </li>
          <li>Resend : adresse e-mail et contenu des e-mails envoyés.</li>
          <li>Google : seulement si vous utilisez la connexion avec Google.</li>
          <li>
            Upstash, lorsqu’il est utilisé pour limiter les tentatives : des compteurs
            identifiés par une empreinte, sans adresse en clair.
          </li>
          <li>WhatsApp : seulement si vous nous écrivez par ce moyen.</li>
          <li>
            Si vous rejoignez un centre : son responsable voit votre nom, votre adresse
            e-mail et la date de création de votre compte.
          </li>
        </ul>
        <p>
          Ces prestataires peuvent traiter des données hors du Cameroun. Les personnes qui
          administrent le service peuvent consulter les données nécessaires à sa gestion.
          Vos données ne sont pas vendues.
        </p>
      </Section>

      <section id="cookies" className="scroll-mt-4">
        <Section title="Cookies et stockage sur votre appareil">
          <ul>
            <li>
              Cookies de connexion : garder votre session ouverte et protéger les
              formulaires de connexion.
            </li>
            <li>
              Cookie de langue (<code>locale</code>) : retenir votre choix français ou
              allemand, pendant un an.
            </li>
            <li>
              Stockage local du navigateur : réponses et état de l’examen en cours
              (chronomètre, audio), progression dans la préparation, et le fait que vous
              avez fermé le bandeau d’information.
            </li>
          </ul>
          <p>
            Ces éléments sont nécessaires au fonctionnement. Les effacer peut vous
            déconnecter.
          </p>
        </Section>
      </section>

      <Section title="Durée de conservation">
        <p>
          <Fill field="dataRetention" />.
        </p>
      </Section>

      <Section title="Vos demandes">
        <p>
          Vous pouvez demander à consulter, corriger ou supprimer vos données via la{" "}
          <Link href="/contact">page Contact</Link>. La suppression d’un compte se fait sur
          demande ; dans l’application, elle efface aussi ses examens, ses résultats et
          son historique de paiements. Les prestataires de paiement gardent leurs propres
          enregistrements selon leurs règles.
        </p>
      </Section>
    </LegalPage>
  );
}
