import Link from "next/link";
import { auth } from "@/lib/auth";
import { CookieNotice } from "@/components/legal/CookieNotice";
import { LegalLinks } from "@/components/legal/LegalLinks";
import { LanguageSwitcher } from "@/i18n/LanguageSwitcher";
import { common } from "@/i18n/messages/common";
import { getLocale } from "@/i18n/server";

/**
 * Layout des pages publiques (landing, pricing).
 * Sobriété volontaire — même langage visuel que le simulateur.
 */
export default async function MarketingLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const session = await auth();
  const t = common[await getLocale()];
  const loggedIn = !!session?.user?.id;

  return (
    <div className="tactile min-h-screen">
      <header className="border-b border-border">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3">
          <Link href="/" className="text-[13px] font-semibold tracking-wide">
            TELC SIMULATOR PRO
          </Link>
          <nav className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[13px] text-muted">
            <Link href="/vorbereitung" className="hover:text-foreground">
              {t.nav.preparation}
            </Link>
            <Link href="/pricing" className="hover:text-foreground">
              {t.nav.pricing}
            </Link>
            {loggedIn ? (
              // Déjà connecté : pas de « Anmelden » — accès direct à l'app.
              <Link
                href="/dashboard"
                className="border border-border px-2.5 py-1 rounded-sm hover:bg-surface"
              >
                {t.nav.app}
              </Link>
            ) : (
              <>
                <Link href="/login" className="hover:text-foreground">
                  {t.nav.login}
                </Link>
                <Link
                  href="/register"
                  className="border border-border px-2.5 py-1 rounded-sm hover:bg-surface"
                >
                  {t.nav.register}
                </Link>
              </>
            )}
            <LanguageSwitcher />
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-4 py-8">{children}</main>
      <footer className="border-t border-border">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2 px-4 py-4 text-[12px] text-muted">
          <span>{t.footer.tagline}</span>
          <span>{t.footer.notAffiliated}</span>
        </div>
        <div className="mx-auto max-w-5xl px-4 pb-4">
          <LegalLinks />
        </div>
      </footer>
      <CookieNotice />
    </div>
  );
}
