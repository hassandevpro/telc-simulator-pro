import Link from "next/link";
import { redirect } from "next/navigation";
import { currentRole } from "@/lib/admin-guard";
import { SignOutButton } from "@/components/auth";

/**
 * Layout admin avec garde de rôle (ARCHITECTURE.md §2).
 * Le proxy (src/proxy.ts) protège déjà /admin (connexion requise) ; cette garde
 * vérifie en plus le rôle. Les rôles seront réellement attribués au
 * Sprint 9 (auth) — la garde est active dès maintenant.
 */
export default async function AdminLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  // Rôle relu EN BASE (pas dans le JWT) : un rôle révoqué n'ouvre plus rien.
  const role = await currentRole();

  // Administration plateforme : SUPER_ADMIN uniquement. Un CENTER_ADMIN est
  // redirigé vers son espace centre.
  if (role === "CENTER_ADMIN") {
    redirect("/center");
  }
  if (role !== "SUPER_ADMIN") {
    redirect("/login");
  }

  return (
    <div className="min-h-screen">
      <header className="border-b border-border">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3">
          <Link
            href="/admin"
            className="text-[13px] font-semibold tracking-wide"
          >
            TELC SIMULATOR PRO — ADMINISTRATION
          </Link>
          <nav className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[13px] text-muted">
            <Link href="/admin/exams" className="hover:text-foreground">
              Examens
            </Link>
            <Link href="/admin/questions" className="hover:text-foreground">
              Questions
            </Link>
            <Link href="/admin/audio" className="hover:text-foreground">
              Audio
            </Link>
            <Link href="/admin/users" className="hover:text-foreground">
              Utilisateurs
            </Link>
            <Link href="/admin/payments" className="hover:text-foreground">
              Paiements
            </Link>
            <Link href="/admin/parcours" className="hover:text-foreground">
              Parcours
            </Link>
            <Link href="/admin/relances" className="hover:text-foreground">
              Relances
            </Link>
            <Link href="/admin/sessions" className="hover:text-foreground">
              Sitzungen
            </Link>
            <Link href="/dashboard" className="hover:text-foreground">
              Zur Übersicht
            </Link>
            <SignOutButton />
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-6">{children}</main>
    </div>
  );
}
