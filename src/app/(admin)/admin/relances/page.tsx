import { notFound } from "next/navigation";
import { siteUrl } from "@/config/site";
import { requireAdmin } from "@/lib/admin-guard";
import { db } from "@/lib/db";
import { formatDateFr } from "@/lib/payments/payment-state";
import { customerWhatsappLink } from "@/lib/renewal-whatsapp";

const DAY_MS = 86_400_000;
const LIMIT = 200;

/** Accès payants qui se terminent dans les 3 jours : à relancer. */
export default async function AdminRenewalsPage() {
  if (!(await requireAdmin())) notFound();

  const now = new Date();
  const users = await db.user.findMany({
    where: {
      plan: { not: "FREE" },
      planExpiresAt: { gt: now, lte: new Date(now.getTime() + 3 * DAY_MS) },
    },
    orderBy: { planExpiresAt: "asc" },
    take: LIMIT,
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      plan: true,
      planExpiresAt: true,
      renewalReminders: { select: { kind: true, accessEndsAt: true } },
    },
  });
  const renewUrl = `${siteUrl()}/pricing`;

  return (
    <section lang="fr">
      <h1 className="text-xl font-semibold">Relances</h1>
      <p className="mt-1 max-w-2xl text-[13px] text-muted">
        Accès payants qui se terminent dans les 3 prochains jours. Les e-mails partent
        automatiquement une fois par jour ; le lien WhatsApp ouvre un message prérempli
        que vous envoyez vous-même.
      </p>
      {users.length === 0 ? (
        <p className="mt-4 text-[14px]">Aucun accès ne se termine dans les 3 jours.</p>
      ) : (
        <ul className="mt-4 divide-y divide-border border-y border-border">
          {users.map((user) => {
            const endsAt = user.planExpiresAt!;
            const endsOn = formatDateFr(endsAt);
            const sent = user.renewalReminders
              .filter((r) => r.accessEndsAt.getTime() === endsAt.getTime())
              .map((r) => (r.kind === "J3" ? "J-3" : "J-0"));
            const link = customerWhatsappLink(
              user.phone,
              `Bonjour ${user.name}, votre accès à TELC Simulator Pro se termine le ${endsOn}. Rien n’est prélevé automatiquement. Pour le renouveler : ${renewUrl}`,
            );
            return (
              <li key={user.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                <div className="min-w-0">
                  <p className="text-[14px] font-medium">{user.name}</p>
                  <p className="break-all text-[12px] text-muted">
                    {user.email} · {user.plan} · fin le {endsOn} · e-mail :{" "}
                    {sent.length ? `envoyé (${sent.join(", ")})` : "pas encore envoyé"}
                  </p>
                </div>
                {link ? (
                  <a
                    href={link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-sm border border-border px-3 py-2 text-[13px] hover:bg-surface"
                  >
                    WhatsApp
                  </a>
                ) : (
                  <span className="text-[12px] text-muted">Numéro absent ou illisible</span>
                )}
              </li>
            );
          })}
        </ul>
      )}
      {users.length === LIMIT ? (
        <p className="mt-2 text-[12px] text-muted">Liste limitée aux {LIMIT} échéances les plus proches.</p>
      ) : null}
    </section>
  );
}
