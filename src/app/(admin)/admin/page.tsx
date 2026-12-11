import { Card } from "@/components/ui";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/admin-guard";
import { db } from "@/lib/db";

/**
 * Statistiques d'administration. v1 : compteurs base — les statistiques
 * de sessions candidates arrivent avec la persistance v2.
 */
export default async function AdminHomePage() {
  // Défense en profondeur : la page lit la base, elle vérifie elle-même le
  // rôle (en base) au lieu de se fier seulement au layout.
  if (!(await requireAdmin())) notFound();
  let visits: { label: string; visitors: number; views: number }[] = [];
  try {
    const [r] = await db.$queryRaw<
      Record<string, bigint | null>[]
    >`SELECT
        COUNT(*) FILTER (WHERE day = CURRENT_DATE) AS tv,
        COALESCE(SUM(views) FILTER (WHERE day = CURRENT_DATE),0) AS tp,
        COUNT(*) FILTER (WHERE day > CURRENT_DATE - 7) AS wv,
        COALESCE(SUM(views) FILTER (WHERE day > CURRENT_DATE - 7),0) AS wp,
        COUNT(*) FILTER (WHERE day > CURRENT_DATE - 30) AS mv,
        COALESCE(SUM(views) FILTER (WHERE day > CURRENT_DATE - 30),0) AS mp,
        COUNT(*) AS av, COALESCE(SUM(views),0) AS ap
      FROM "VisitDay"`;
    const pick = (k: string, label: string) => ({
      label,
      visitors: Number(r?.[k + "v"] ?? 0),
      views: Number(r?.[k + "p"] ?? 0),
    });
    visits = [
      pick("t", "Visiteurs aujourd'hui"),
      pick("w", "7 derniers jours"),
      pick("m", "30 derniers jours"),
      pick("a", "Depuis le début"),
    ];
  } catch {
    visits = [];
  }
  let stats: {
    users: number;
    exams: number;
    published: number;
    questions: number;
  } | null = null;
  try {
    const [users, exams, published, questions] = await Promise.all([
      db.user.count(),
      db.exam.count(),
      db.exam.count({ where: { isPublished: true } }),
      db.question.count(),
    ]);
    stats = { users, exams, published, questions };
  } catch {
    stats = null;
  }

  const cards = stats
    ? [
        { label: "Benutzer", value: stats.users },
        { label: "Examen", value: stats.exams },
        { label: "Veröffentlicht", value: stats.published },
        { label: "Fragen", value: stats.questions },
      ]
    : [];

  return (
    <section>
      <h1 className="text-xl font-semibold">Statistiques</h1>
      {visits.length > 0 && (
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {visits.map((v) => (
            <Card key={v.label} className="p-4">
              <p className="text-[12px] uppercase tracking-wider text-muted">{v.label}</p>
              <p className="mt-1 text-2xl font-semibold tabular-nums">{v.visitors}</p>
              <p className="text-[12px] text-muted">{v.views} pages vues</p>
            </Card>
          ))}
        </div>
      )}
      {stats ? (
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {cards.map((card) => (
            <Card key={card.label} className="p-4">
              <p className="text-[12px] uppercase tracking-wider text-muted">
                {card.label}
              </p>
              <p className="mt-1 text-2xl font-semibold tabular-nums">
                {card.value}
              </p>
            </Card>
          ))}
        </div>
      ) : (
        <p className="mt-4 text-[13px] text-danger">
          Base de données non joignable — vérifier DATABASE_URL.
        </p>
      )}
      <p className="mt-4 text-[12px] text-muted">
        Les statistiques de sessions candidates arriveront avec la
        persistance serveur (v2) — les sessions v1 vivent en LocalStorage.
      </p>
    </section>
  );
}
