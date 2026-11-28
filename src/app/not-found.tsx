import type { Metadata } from "next";
import Link from "next/link";
import { system } from "@/i18n/messages/system";
import { getLocale } from "@/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  return { title: system[await getLocale()].notFound.title };
}

export default async function NotFound() {
  const t = system[await getLocale()].notFound;
  return (
    <main className="tactile mx-auto max-w-md px-4 py-16">
      <p className="text-[12px] uppercase tracking-widest text-muted">404</p>
      <h1 className="mt-2 text-xl font-semibold">{t.title}</h1>
      <p className="mt-2 text-[14px] text-muted">{t.text}</p>
      <p className="mt-6 flex flex-col items-start gap-2 text-[14px]">
        <Link href="/" className="cible text-accent underline underline-offset-2">
          {t.home}
        </Link>
        <Link href="/vorbereitung" className="cible text-accent underline underline-offset-2">
          {t.preparation}
        </Link>
      </p>
    </main>
  );
}
