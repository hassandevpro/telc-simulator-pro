import { Card } from "@/components/ui";
import { projectPassProbability } from "@/lib/scoring/pass-probability";
import { EXAM_STRUCTURES, getPart } from "@/config/exam-structure";
import type { SessionScore } from "@/types/scoring";
import { useLocale } from "@/i18n/LocaleProvider";
import { account } from "@/i18n/messages/account";

/**
 * Projection de réussite — arithmétique de seuil, pas de pseudo-magie.
 * Affiche les points Schreiben nécessaires et trois scénarios.
 */
export function PassProbability({ score }: { score: SessionScore }) {
  const t = account[useLocale()].results;
  const projection = projectPassProbability(score);
  const structure = EXAM_STRUCTURES.B2;

  const chosenLabel = score.writing.chosenPartId
    ? (getPart(structure, "schreiben", score.writing.chosenPartId)?.label ??
      score.writing.chosenPartId)
    : null;

  const verdictText =
    projection.verdict === "secured"
      ? t.secured
      : projection.verdict === "impossible"
        ? t.impossible
        : t.needed(projection.neededWritingPoints, score.writing.maxPoints);

  return (
    <Card className="p-4">
      <h2 className="text-[13px] font-semibold uppercase tracking-wide">
        {t.projectionTitle}
      </h2>
      <p
        className={
          "mt-2 text-[13px] " +
          (projection.verdict === "impossible" ? "text-danger" : "")
        }
      >
        {verdictText}
      </p>

      <div className="mt-3 divide-y divide-border border-t border-border">
        {projection.scenarios.map((scenario, index) => (
          <div
            key={scenario.label}
            className="flex items-center justify-between py-1.5 text-[13px]"
          >
            <span className="text-muted">{t.scenarios[index] ?? scenario.label}</span>
            <span className="font-mono tabular-nums">
              {scenario.totalPoints} / {score.writtenMaxPoints} (
              {Math.round(scenario.totalRatio * 100)} %) ·{" "}
              {scenario.passes ? t.pass : t.fail}
            </span>
          </div>
        ))}
      </div>

      <p className="mt-3 text-[12px] text-muted">
        {chosenLabel
          ? t.writing(chosenLabel, score.writing.wordCount)
          : t.noWriting}{" "}
        {t.noOral}
      </p>
    </Card>
  );
}
