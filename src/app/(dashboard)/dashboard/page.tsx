import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { StartExamCard } from "@/components/exam/StartExamCard";
import { SessionList } from "@/components/results";
import { listAvailableExams } from "@/lib/exam-content";
import { getAccessState } from "@/lib/entitlements";
import { db } from "@/lib/db";
import { account } from "@/i18n/messages/account";
import { getLocale } from "@/i18n/server";

const cta =
  "inline-flex items-center whitespace-nowrap rounded-sm bg-accent px-3 py-1.5 text-[13px] font-medium text-white";

/**
 * Dashboard candidat. Les examens ne sont listés qu'avec un pack actif.
 * Jamais eu de pack ni passé d'examen → page de vente des packs. Pack terminé
 * → résultats en lecture seule et bouton « Renouveler ».
 */
export default async function DashboardPage() {
  const locale = await getLocale();
  const t = account[locale].dashboard;
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) redirect("/login?callbackUrl=/dashboard");

  const state = await getAccessState(userId);
  const open = state.levels.length > 0;
  if (!open && !state.hasHistory && !state.pendingOrderReference) redirect("/packs");

  const [exams, done] = await Promise.all([
    listAvailableExams(state.levels),
    db.examSession.findMany({
      where: { userId, status: { in: ["SUBMITTED", "SCORED"] } },
      select: { examId: true },
    }),
  ]);
  const doneExamIds = new Set(done.map((row) => row.examId));

  return (
    <section>
      <h1 className="text-xl font-semibold">
        {t.title}
        {session.user?.name ? (
          <span className="ml-2 text-base font-normal text-muted">— {session.user.name}</span>
        ) : null}
      </h1>

      {state.pendingOrderReference && !open ? (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-sm border border-accent bg-surface px-4 py-3">
          <div>
            <p className="text-[14px] font-semibold">{t.pendingTitle}</p>
            <p className="mt-0.5 text-[13px] text-muted">{t.pendingText}</p>
          </div>
          <Link href={`/orders/${state.pendingOrderReference}`} className={cta}>
            {t.pendingLink}
          </Link>
        </div>
      ) : null}

      {!open && !state.pendingOrderReference ? (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-sm border border-accent bg-surface px-4 py-3">
          <div>
            <p className="text-[14px] font-semibold">{t.expiredTitle}</p>
            <p className="mt-0.5 text-[13px] text-muted">{t.expiredText}</p>
          </div>
          <Link href="/packs" className={cta}>
            {t.unlock}
          </Link>
        </div>
      ) : null}

      {open ? (
        <>
          <h2 className="mt-6 text-[13px] font-semibold uppercase tracking-wide text-muted">
            {t.available}
          </h2>
          <div className="mt-2 space-y-2">
            {exams.length === 0 ? <p className="text-[13px] text-muted">{t.noExams}</p> : null}
            {exams.map((exam) => (
              <StartExamCard
                key={exam.examId}
                examId={exam.examId}
                examTitle={exam.title}
                level={exam.level}
                ownerKey={userId}
                done={doneExamIds.has(exam.examId)}
              />
            ))}
          </div>
        </>
      ) : null}

      <h2 className="mt-8 text-[13px] font-semibold uppercase tracking-wide text-muted">
        {t.sessions}
      </h2>
      <div className="mt-2">
        <SessionList ownerKey={userId} />
      </div>
    </section>
  );
}
