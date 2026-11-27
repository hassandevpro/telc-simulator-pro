import { LEGAL_FIELDS, LEGAL_INFO, type LegalField } from "@/config/legal";

/** Information juridique, ou un repère visible tant qu'elle manque. */
export function Fill({ field }: { field: LegalField }) {
  const value = LEGAL_INFO[field]?.trim();
  if (value) return <>{value}</>;
  return (
    <mark className="border border-danger bg-background px-1 text-danger">
      [à compléter : {LEGAL_FIELDS[field]}]
    </mark>
  );
}

/** Gabarit sobre des pages légales : une colonne lisible sur téléphone. */
export function LegalPage({
  title,
  dated = false,
  lang = "fr",
  children,
}: {
  title: string;
  /** Affiche la date d'entrée en vigueur (textes contractuels). */
  dated?: boolean;
  /** Les textes contractuels n'existent qu'en français. */
  lang?: "fr" | "de";
  children: React.ReactNode;
}) {
  return (
    <article lang={lang} className="mx-auto max-w-2xl break-words">
      <h1 className="text-xl font-semibold">{title}</h1>
      {dated ? (
        <p className="mt-1 text-[12px] text-muted">
          En vigueur depuis le : <Fill field="effectiveDate" />
        </p>
      ) : null}
      <div className="mt-2 text-[14px] leading-relaxed">{children}</div>
    </article>
  );
}

export function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-6 space-y-2 [&_a]:text-accent [&_a]:underline [&_a]:underline-offset-2 [&_ul]:list-disc [&_ul]:space-y-1 [&_ul]:pl-5">
      <h2 className="text-[15px] font-semibold">{title}</h2>
      {children}
    </section>
  );
}
