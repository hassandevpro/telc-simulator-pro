import { ResultView } from "@/components/results";
import { account } from "@/i18n/messages/account";
import { getLocale } from "@/i18n/server";

/** Détail d'un résultat : synthèse, prognose, détail par section. */
export default async function ResultDetailPage({
  params,
}: {
  params: Promise<{ sessionId: string }>;
}) {
  const { sessionId } = await params;
  const t = account[await getLocale()].results;
  return (
    <section>
      <h1 className="text-xl font-semibold">{t.detailTitle}</h1>
      <div className="mt-4">
        <ResultView sessionId={sessionId} />
      </div>
    </section>
  );
}
