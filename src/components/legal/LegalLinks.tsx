import Link from "next/link";
import { LEGAL_PAGES } from "@/config/legal";

/** Liens légaux et d'aide, en pied de page (jamais en mode examen). */
export function LegalLinks({ className = "" }: { className?: string }) {
  return (
    <nav lang="fr" aria-label="Informations légales et aide" className={className}>
      <ul className="flex flex-wrap items-center gap-x-4 text-[12px] text-muted">
        {LEGAL_PAGES.map((page) => (
          <li key={page.href}>
            <Link href={page.href} className="inline-block py-1.5 underline underline-offset-2">
              {page.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
