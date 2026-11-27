import { redirect } from "next/navigation";
import { requireCenterAdmin } from "@/lib/admin-guard";
import { CenterManager } from "@/components/center/CenterManager";
import { center as messages } from "@/i18n/messages/center";
import { getLocale } from "@/i18n/server";

/** Espace de gestion d'un centre — CENTER_ADMIN ou propriétaire d'un centre. */
export default async function CenterPage({
  searchParams,
}: {
  searchParams: Promise<{ payment?: string }>;
}) {
  const session = await requireCenterAdmin();
  if (!session) {
    redirect("/dashboard");
  }
  const { payment } = await searchParams;
  const t = messages[await getLocale()];

  return (
    <section>
      <h1 className="text-xl font-semibold">{t.title}</h1>
      <p className="mt-1 text-[13px] text-muted">
        {t.intro}
      </p>
      <div className="mt-4">
        <CenterManager paymentSuccess={payment === "success"} />
      </div>
    </section>
  );
}
