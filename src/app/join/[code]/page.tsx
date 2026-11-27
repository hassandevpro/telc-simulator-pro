import { db } from "@/lib/db";
import { JoinCenter } from "@/components/center/JoinCenter";
import { LanguageSwitcher } from "@/i18n/LanguageSwitcher";
import { center as messages } from "@/i18n/messages/center";
import { getLocale } from "@/i18n/server";

/** Adhésion à un centre via un lien d'invitation contenant la clé. */
export default async function JoinByCodePage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  const t = messages[await getLocale()].join;
  const center = await db.center
    .findUnique({ where: { inviteCode: code }, select: { name: true } })
    .catch(() => null);

  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <div className="mb-4 flex justify-end">
        <LanguageSwitcher />
      </div>
      {center ? (
        <JoinCenter code={code} centerName={center.name} />
      ) : (
        <p className="text-[13px] text-danger">
          {t.invalidLink}
        </p>
      )}
    </div>
  );
}
