import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { LessonBlocks } from "@/components/vorbereitung/LessonBlocks";
import { LessonInteractive } from "@/components/vorbereitung/LessonInteractive";
import {
  getLesson,
  getLessonNeighbours,
  getTrack,
  lessonMaxScore,
} from "@/content/vorbereitung";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { preparation } from "@/i18n/messages/preparation";
import { getLocale } from "@/i18n/server";

export async function generateMetadata({
  params,
}: PageProps<"/vorbereitung/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const lesson = getLesson(slug);
  const t = preparation[await getLocale()];
  if (!lesson) return { title: t.lessonNotFound };

  return {
    title: t.lessonMetaTitle(lesson.title, lesson.levels.join("/")),
    description: lesson.subtitle,
    alternates: { canonical: `/vorbereitung/${lesson.slug}` },
  };
}

/**
 * Une leçon. Page PUBLIQUE : le contenu est rendu côté serveur (donc
 * indexable et sans JavaScript), seuls les exercices et le marquage de
 * progression sont interactifs.
 */
export default async function LessonPage({
  params,
}: PageProps<"/vorbereitung/[slug]">) {
  const { slug } = await params;
  const lesson = getLesson(slug);
  if (!lesson) notFound();

  const t = preparation[await getLocale()];
  const track = getTrack(lesson.track);
  const { previous, next } = getLessonNeighbours(slug);

  // Progression déjà enregistrée (candidat connecté uniquement).
  const session = await auth();
  const userId = session?.user?.id;
  const row = userId
    ? await db.lessonProgress.findUnique({
        where: { userId_lessonSlug: { userId, lessonSlug: slug } },
        select: { completed: true, score: true, maxScore: true },
      })
    : null;

  return (
    <article className="space-y-8">
      <nav className="text-[12px] text-muted">
        <Link href="/vorbereitung" className="cible hover:text-foreground">
          {t.title}
        </Link>
        {track ? <span> / {t.tracks[track.id].label}</span> : null}
      </nav>

      <header className="space-y-2 border-b border-border pb-5">
        <h1 lang="de" className="text-[22px] font-semibold tracking-tight">
          {lesson.title}
        </h1>
        <p lang="de" className="text-[14px] text-muted">{lesson.subtitle}</p>
        <p className="flex flex-wrap gap-x-3 text-[12px] text-muted">
          <span>{t.level} {lesson.levels.join(" · ")}</span>
          <span>{t.readingTime(lesson.minutes)}</span>
          {lesson.exercises.length > 0 ? (
            <span>
              {t.exercisesCount(lesson.exercises.length)} · {t.items(lessonMaxScore(lesson))}
            </span>
          ) : null}
        </p>
      </header>

      {lesson.sections.map((section) => (
        <section key={section.id} lang="de" className="space-y-3">
          <h2 className="text-[15px] font-semibold">{section.title}</h2>
          <LessonBlocks blocks={section.blocks} labels={{ tip: t.tip, pitfall: t.pitfall }} />
        </section>
      ))}

      <LessonInteractive
        slug={lesson.slug}
        exercises={lesson.exercises}
        authenticated={!!userId}
        initialEntry={
          row
            ? {
                completed: row.completed,
                score: row.score,
                maxScore: row.maxScore,
              }
            : undefined
        }
      />

      <nav lang="de" className="flex items-center justify-between gap-3 border-t border-border pt-4 text-[13px]">
        {previous ? (
          <Link
            href={`/vorbereitung/${previous.slug}`}
            className="cible text-muted hover:text-foreground"
          >
            ← {previous.title}
          </Link>
        ) : (
          <span />
        )}
        {next ? (
          <Link
            href={`/vorbereitung/${next.slug}`}
            className="cible text-right text-muted hover:text-foreground"
          >
            {next.title} →
          </Link>
        ) : (
          <span />
        )}
      </nav>
    </article>
  );
}
