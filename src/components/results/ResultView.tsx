"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Card } from "@/components/ui";
import { sessionRepository } from "@/lib/repository";
import type { PersistedSessionState } from "@/types/session";
import { PassProbability } from "./PassProbability";
import { ScoreSummary } from "./ScoreSummary";
import { SectionBreakdown } from "./SectionBreakdown";
import { INTL_TAG } from "@/i18n/config";
import { useLocale } from "@/i18n/LocaleProvider";
import { account } from "@/i18n/messages/account";

/**
 * Détail d'un résultat — charge la session depuis le repository (v1 :
 * LocalStorage, donc côté client) et assemble les trois blocs d'affichage.
 * v2 : deviendra une lecture serveur du modèle Result en base.
 */
export function ResultView({ sessionId }: { sessionId: string }) {
  const locale = useLocale();
  const t = account[locale].results;
  const [state, setState] = useState<PersistedSessionState | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void sessionRepository.load(sessionId).then((session) => {
      if (cancelled) return;
      setState(session);
      setLoaded(true);
    });
    return () => {
      cancelled = true;
    };
  }, [sessionId]);

  if (!loaded) {
    return <p className="text-[13px] text-muted">{account[locale].sessions.loading}</p>;
  }

  const score = state?.result ?? null;
  if (!state || !score) {
    return (
      <Card muted className="p-4 text-[13px]">
        {t.none}
        {state && state.status !== "SCORED" ? (
          <>
            {" "}
            <Link
              href={`/session/${sessionId}/abgabe`}
              className="text-accent underline underline-offset-2"
            >
              {t.toSubmit}
            </Link>
          </>
        ) : null}
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <ScoreSummary score={score} />
      <PassProbability score={score} />
      <SectionBreakdown score={score} />
      <p className="text-[12px] text-muted">
        {t.scoredAt(
          new Date(score.scoredAt).toLocaleString(INTL_TAG[locale], {
            dateStyle: "medium",
            timeStyle: "short",
          }),
        )}
      </p>
    </div>
  );
}
