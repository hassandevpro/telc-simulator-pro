import { requestLocale } from "@/i18n/config";
import { center as messages } from "@/i18n/messages/center";
import { NextResponse } from "next/server";
import { requireCenterAdmin } from "@/lib/admin-guard";
import { db } from "@/lib/db";

/** Retire un étudiant du centre (il perd l'accès via le centre). */
export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ userId: string }> },
) {
  const t = messages[requestLocale(request)].api;
  const session = await requireCenterAdmin();
  if (!session?.user?.id) {
    return NextResponse.json({ error: t.forbidden }, { status: 403 });
  }
  const { userId } = await params;

  const center = await db.center.findUnique({
    where: { ownerId: session.user.id },
    select: { id: true },
  });
  if (!center) {
    return NextResponse.json({ error: t.noCenter }, { status: 404 });
  }

  // On ne détache QUE des membres de SON centre.
  const result = await db.user.updateMany({
    where: { id: userId, centerId: center.id },
    data: { centerId: null, centerJoinedAt: null },
  });
  if (result.count === 0) {
    return NextResponse.json({ error: t.notMember }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}
