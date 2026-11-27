import { auth } from "@/lib/auth";
import { SessionList } from "@/components/results";
import { account } from "@/i18n/messages/account";
import { getLocale } from "@/i18n/server";

/** Historique des sessions et résultats — cloisonné à l'utilisateur courant. */
export default async function ResultsPage() {
  const session = await auth();
  const t = account[await getLocale()].results;
  return (
    <section>
      <h1 className="text-xl font-semibold">{t.title}</h1>
      <p className="mt-1 text-[13px] text-muted">
        {t.intro}
      </p>
      <div className="mt-4">
        <SessionList ownerKey={session?.user?.id} />
      </div>
    </section>
  );
}
