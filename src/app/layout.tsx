import type { Metadata } from "next";
import { LocaleProvider } from "@/i18n/LocaleProvider";
import { getLocale } from "@/i18n/server";
import { common } from "@/i18n/messages/common";
import "./globals.css";

/** Titre et description dans la langue du visiteur (français par défaut). */
export async function generateMetadata(): Promise<Metadata> {
  const t = common[await getLocale()].meta;
  return { title: "TELC Simulator Pro", description: t.description };
}

/**
 * Layout racine.
 * Volontairement minimal : chaque route group ((marketing), (auth),
 * (dashboard), (exam), (admin)) définit son propre layout, radicalement
 * différent. Le mode examen en particulier est isolé du reste du produit.
 * Police : pile système (ui-sans-serif), conformément au design system —
 * aucune webfont, fidèle aux logiciels d'examen institutionnels.
 */
export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const locale = await getLocale();
  return (
    <html lang={locale}>
      <body>
        <LocaleProvider locale={locale}>{children}</LocaleProvider>
      </body>
    </html>
  );
}
