import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { getAccessState } from "@/lib/entitlements";
import { formatDate } from "@/lib/payments/payment-state";
import { AccountMenu } from "@/components/account";
import { CookieNotice } from "@/components/legal/CookieNotice";
import { LegalLinks } from "@/components/legal/LegalLinks";
import { LanguageSwitcher } from "@/i18n/LanguageSwitcher";
import { account } from "@/i18n/messages/account";
import { getLocale } from "@/i18n/server";

/**
 * Layout de l'espace candidat connecté (dashboard, résultats).
 * Les routes du groupe sont protégées par le proxy (src/proxy.ts) ; le layout
 * affiche la navigation et la déconnexion.
 */
export default async function DashboardLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const locale = await getLocale();
  const t = account[locale].nav;
  const session = await auth();
  const role = session?.user?.role;
  const userId = session?.user?.id;
  // Le proxy ne lit que le cookie : une session fermée côté serveur (mot de
  // passe changé, compte supprimé) est renvoyée ici vers la connexion.
  if (!userId) redirect("/login");

  const state = await getAccessState(userId);
  const access = state.isAdmin
    ? "∞"
    : state.levels.length
      ? state.levels
          .map((level) => `${level} · ${account[locale].untilShort(formatDate(state.until[level]!, locale))}`)
          .join(", ")
      : account[locale].noPack;

  return (
    <div className="tactile min-h-screen">
      <header className="border-b border-border">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-2.5">
          <Link
            href="/dashboard"
            className="text-[13px] font-semibold tracking-wide"
          >
            PASSÉO
          </Link>
          <nav className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[13px] text-muted">
            <Link href="/dashboard" className="hover:text-foreground">
              {t.overview}
            </Link>
            <Link href="/results" className="hover:text-foreground">
              {t.results}
            </Link>
            <LanguageSwitcher />
            <AccountMenu
              name={session?.user?.name ?? ""}
              email={session?.user?.email ?? ""}
              access={access}
              isSuperAdmin={role === "SUPER_ADMIN"}
            />
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-6">{children}</main>
      <footer className="border-t border-border">
        <LegalLinks className="mx-auto max-w-6xl px-4 py-3" />
      </footer>
      <CookieNotice />
    </div>
  );
}
