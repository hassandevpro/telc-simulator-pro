"use client";

import Link from "next/link";
import { Button, Card } from "@/components/ui";
import type { Exercise } from "@/content/vorbereitung";
import {
  useVorbereitungProgress,
  type LessonProgressEntry,
} from "@/hooks/useVorbereitungProgress";
import { ExerciseRunner } from "./ExerciseRunner";
import { useLocale } from "@/i18n/LocaleProvider";
import { preparation } from "@/i18n/messages/preparation";

/**
 * Partie interactive d'une leçon : exercices corrigés + marquage « erledigt ».
 * Regroupés dans UN seul composant client pour n'ouvrir qu'une instance du
 * hook de progression (une seule hydratation, une seule source de vérité).
 */
export function LessonInteractive({
  slug,
  exercises,
  authenticated,
  initialEntry,
}: {
  slug: string;
  exercises: Exercise[];
  authenticated: boolean;
  initialEntry?: LessonProgressEntry;
}) {
  const t = preparation[useLocale()];
  const { progress, save } = useVorbereitungProgress(
    authenticated,
    initialEntry ? { [slug]: initialEntry } : {},
  );

  const entry = progress[slug];
  const completed = entry?.completed ?? false;

  return (
    <div className="space-y-8">
      {exercises.length > 0 ? (
        <section>
          <h2 className="mb-3 text-[15px] font-semibold">{t.exercises}</h2>
          <ExerciseRunner
            exercises={exercises}
            onScored={(score, maxScore) => save(slug, { score, maxScore })}
          />
        </section>
      ) : null}

      <Card muted className="flex flex-wrap items-center justify-between gap-3 p-4">
        <div>
          <p className="text-[14px] font-medium">
            {completed ? t.markedDone : t.finish}
          </p>
          <p className="text-[12px] text-muted">
            {authenticated ? t.savedAccount : t.savedBrowser}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {!authenticated ? (
            <Link href="/login" className="cible text-[13px] text-muted hover:text-foreground">
              {t.login}
            </Link>
          ) : null}
          <Button
            variant={completed ? "secondary" : "primary"}
            onClick={() => save(slug, { completed: !completed })}
          >
            {completed ? t.unmark : t.mark}
          </Button>
        </div>
      </Card>
    </div>
  );
}
