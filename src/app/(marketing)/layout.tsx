import Link from "next/link";
import { auth } from "@/lib/auth";
import { CookieNotice } from "@/components/legal/CookieNotice";
import { LegalLinks } from "@/components/legal/LegalLinks";
import { NOT_AFFILIATED_FR } from "@/config/legal";

/**
 * Layout des pages publiques (landing, pricing).
 * Sobriété volontaire — même langage visuel que le simulateur.
 */
export default async function MarketingLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const session = await auth();
  const loggedIn = !!session?.user?.id;

  return (
    <div className="min-h-screen">
      <header className="border-b border-border">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3">
          <Link href="/" className="text-[13px] font-semibold tracking-wide">
            TELC SIMULATOR PRO
          </Link>
          <nav className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[13px] text-muted">
            <Link href="/vorbereitung" className="hover:text-foreground">
              Vorbereitung
            </Link>
            <Link href="/pricing" className="hover:text-foreground">
              Preise
            </Link>
            {loggedIn ? (
              // Déjà connecté : pas de « Anmelden » — accès direct à l'app.
              <Link
                href="/dashboard"
                className="border border-border px-2.5 py-1 rounded-sm hover:bg-surface"
              >
                Zur App
              </Link>
            ) : (
              <>
                <Link href="/login" className="hover:text-foreground">
                  Anmelden
                </Link>
                <Link
                  href="/register"
                  className="border border-border px-2.5 py-1 rounded-sm hover:bg-surface"
                >
                  Registrieren
                </Link>
              </>
            )}
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-4 py-8">{children}</main>
      <footer className="border-t border-border">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2 px-4 py-4 text-[12px] text-muted">
          <span>TELC Simulator Pro — Prüfungssimulation für telc Deutsch B1/B2.</span>
          <span>
            Kein offizielles Produkt der telc gGmbH. „telc“ ist eine Marke
            der telc gGmbH.
          </span>
        </div>
        <div className="mx-auto max-w-5xl px-4 pb-4">
          <LegalLinks />
          <p lang="fr" className="mt-1 text-[12px] text-muted">{NOT_AFFILIATED_FR}</p>
        </div>
      </footer>
      <CookieNotice />
    </div>
  );
}
