import { auth } from "@/lib/auth";
import { StartExamCard } from "@/components/exam/StartExamCard";
import { SessionList } from "@/components/results";
import { getCurrentUserPlan } from "@/lib/billing";
import { listAvailableExams, resolveDbExamId } from "@/lib/exam-content";
import { creditBalanceFor } from "@/lib/center-seats";
import { db } from "@/lib/db";
import { creditsForPlan } from "@/config/credits";
import { formatDateFr } from "@/lib/payments/payment-state";

/**
 * Dashboard candidat : examen disponible + sessions de l'appareil.
 * Le plan est lu EN BASE (getCurrentUserPlan) — reflète un achat aussitôt et
 * rétrograde à FREE si l'abonnement a expiré, sans reconnexion.
 */
export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ payment?: string; ref?: string }>;
}) {
  const session = await auth();
  const plan = await getCurrentUserPlan();
  const ownerKey = session?.user?.id;
  const exams = await listAvailableExams(plan);
  const { payment, ref } = await searchParams;

  // Crédits (anti-partage) + examens déjà terminés par ce candidat.
  // Un étudiant de centre consomme/voit le pool de son centre (propriétaire).
  let credits = 0;
  let isSuperAdmin = false;
  const doneExamIds = new Set<string>();
  if (ownerKey) {
    const me = await db.user.findUnique({
      where: { id: ownerKey },
      select: { role: true },
    });
    isSuperAdmin = me?.role === "SUPER_ADMIN";
    // Même règle que le débit : pool du centre seulement avec un siège actif.
    credits = await creditBalanceFor(db, ownerKey);
    const doneSessions = await db.examSession.findMany({
      where: { userId: ownerKey, status: { in: ["SUBMITTED", "SCORED"] } },
      select: { examId: true },
    });
    doneSessions.forEach((s) => doneExamIds.add(s.examId));
  }
  // Accueil après paiement Mobile Money : affiché seulement si CE compte a
  // réellement ce paiement en succès. L'adresse, elle, ne prouve rien.
  const confirmed =
    payment === "success" && ref && ownerKey
      ? await db.payment.findFirst({
          where: { providerRef: ref, userId: ownerKey, status: "SUCCESS" },
          select: { plan: true, user: { select: { planExpiresAt: true } } },
        })
      : null;

  // Les examId d'affichage (ex. « demo-b2 ») sont résolus vers l'id en base
  // pour être comparés aux sessions terminées.
  const examCards = await Promise.all(
    exams.map(async (exam) => ({
      exam,
      done: doneExamIds.has(await resolveDbExamId(exam.examId)),
    })),
  );

  return (
    <section>
      <h1 className="text-xl font-semibold">
        Übersicht
        {session?.user?.name ? (
          <span className="ml-2 text-base font-normal text-muted">
            — {session.user.name}
          </span>
        ) : null}
      </h1>

      {confirmed ? (
        <div lang="fr" className="mt-4 rounded-sm border border-accent bg-surface px-4 py-3">
          <p className="text-[14px] font-semibold">Bienvenue, votre accès est actif 🎉</p>
          <p className="mt-0.5 text-[13px] text-muted">
            {creditsForPlan(confirmed.plan)} crédits ajoutés (1 crédit = 1 examen complet).
            Solde : {credits}.
            {confirmed.user.planExpiresAt
              ? ` Accès jusqu’au ${formatDateFr(confirmed.user.planExpiresAt)}.`
              : ""}
          </p>
        </div>
      ) : payment === "success" && !ref ? (
        <p className="mt-4 rounded-sm border border-border bg-surface px-3 py-2 text-[13px]">
          Zahlung erhalten — Ihr Zugang ist aktiv. Die Freischaltung kann einen
          Moment dauern; laden Sie die Seite bei Bedarf neu.
        </p>
      ) : null}

      <div className="mt-6 flex items-center justify-between">
        <h2 className="text-[13px] font-semibold uppercase tracking-wide text-muted">
          Verfügbare Prüfungen
        </h2>
        {!isSuperAdmin ? (
          <span className="text-[12px] text-muted">
            Guthaben:{" "}
            <span className={credits > 0 ? "font-medium" : "font-medium text-danger"}>
              {credits} Credit{credits === 1 ? "" : "s"}
            </span>
          </span>
        ) : null}
      </div>
      <div className="mt-2 space-y-2">
        {examCards.map(({ exam, done }) => (
          <StartExamCard
            key={exam.examId}
            examId={exam.examId}
            examTitle={exam.title}
            level={exam.level}
            ownerKey={ownerKey}
            done={done}
            blocked={!isSuperAdmin && !done && credits <= 0}
          />
        ))}
      </div>

      {plan === "FREE" ? (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-sm border border-accent bg-surface px-4 py-3">
          <div>
            <p className="text-[14px] font-semibold">
              Nur der Demo-Modelltest im Free-Plan
            </p>
            <p className="mt-0.5 text-[13px] text-muted">
              Schalten Sie ab dem Plan Student alle Modelltests frei und üben
              Sie unter echten Prüfungsbedingungen. 1 Credit = 1 komplette
              Prüfung.
            </p>
          </div>
          <a
            href="/pricing"
            className="inline-flex items-center whitespace-nowrap rounded-sm bg-accent px-3 py-1.5 text-[13px] font-medium text-white"
          >
            Jetzt freischalten
          </a>
        </div>
      ) : null}

      <h2 className="mt-8 text-[13px] font-semibold uppercase tracking-wide text-muted">
        Ihre Sitzungen
      </h2>
      <div className="mt-2">
        <SessionList ownerKey={ownerKey} />
      </div>
    </section>
  );
}
