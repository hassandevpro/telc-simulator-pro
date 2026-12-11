import type { Metadata } from "next";
import { PackCards } from "@/components/packs/PackCards";
import { DEFAULT_LEVEL, LEVELS, type PackLevel } from "@/config/packs";
import { auth } from "@/lib/auth";
import { packs } from "@/i18n/messages/packs";
import { getLocale } from "@/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = packs[await getLocale()];
  return { title: t.metaTitle, description: t.metaDescription };
}

export default async function PacksPage({
  searchParams,
}: {
  searchParams: Promise<{ level?: string }>;
}) {
  const locale = await getLocale();
  const t = packs[locale];
  const { level: asked } = await searchParams;
  const level: PackLevel = LEVELS.find((entry) => entry.level === asked)?.level ?? DEFAULT_LEVEL;
  const loggedIn = !!(await auth())?.user?.id;

  return (
    <section>
      <h1 className="text-2xl font-semibold">{t.title}</h1>
      <p className="mt-1 mb-5 text-[14px] text-muted">{t.intro}</p>
      <PackCards level={level} locale={locale} loggedIn={loggedIn} />
    </section>
  );
}
