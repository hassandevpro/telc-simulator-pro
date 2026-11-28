import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/admin-guard";
import { MAX_ADJUST_CREDITS, MAX_ADJUST_DAYS, setManualAccess } from "@/lib/admin-access";

const common = { requestId: z.uuid(), reason: z.string().trim().min(3).max(500) };
const schema = z.discriminatedUnion("action", [
  z.strictObject({
    ...common,
    action: z.literal("grant"),
    plan: z.enum(["STUDENT", "PREMIUM"]),
    days: z.number().int().min(1).max(MAX_ADJUST_DAYS),
    credits: z.number().int().min(0).max(MAX_ADJUST_CREDITS),
  }),
  z.strictObject({ ...common, action: z.literal("remove") }),
]);

/** Accès accordé ou retiré à la main (voir lib/admin-access.ts). */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ userId: string }> },
) {
  const admin = await requireAdmin();
  if (!admin?.user?.id) {
    return NextResponse.json({ error: "Zugriff verweigert." }, { status: 403 });
  }
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Vérifiez l’offre, les jours, les crédits et le motif." },
      { status: 400 },
    );
  }
  const { requestId, reason, ...change } = parsed.data;
  const result = await setManualAccess({
    userId: (await params).userId,
    adminId: admin.user.id,
    requestId,
    reason,
    change,
  });
  if (!result.ok) {
    return NextResponse.json({ error: result.error, code: result.code }, { status: result.status });
  }
  return NextResponse.json(result);
}
