import { CookieNotice } from "@/components/legal/CookieNotice";
import { LegalLinks } from "@/components/legal/LegalLinks";
import { LanguageSwitcher } from "@/i18n/LanguageSwitcher";

/**
 * Layout épuré des pages d'authentification : aucune navigation,
 * formulaire centré (UI au Sprint 9).
 */
export default function AuthLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <div className="tactile flex min-h-screen flex-col bg-surface">
      <div className="flex justify-end px-4 pt-3">
        <LanguageSwitcher />
      </div>
      <div className="flex flex-1 items-center justify-center p-4">{children}</div>
      <LegalLinks className="flex justify-center px-4 pb-3" />
      <CookieNotice />
    </div>
  );
}
