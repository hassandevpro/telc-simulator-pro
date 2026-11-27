import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/admin-guard";
import { MAX_ADJUST_CREDITS, MAX_ADJUST_DAYS, adjustAccess } from "@/lib/admin-access";

const schema = z.object({
  paymentRef: z.string().min(1).max(200),
  requestId: z.uuid(),
  direction: z.enum(["EXTEND", "REVOKE"]),
  days: z.number().int().min(0).max(MAX_ADJUST_DAYS),
  credits: z.number().int().min(0).max(MAX_ADJUST_CREDITS),
  reason: z.string().trim().min(3).max(500),
});

/** Prolongation ou retrait MANUEL d'un accès (voir lib/admin-access.ts). */
export async function POST(request: Request) {
  const admin = await requireAdmin();
  if (!admin?.user?.id) {
    return NextResponse.json({ error: "Zugriff verweigert." }, { status: 403 });
  }
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Vérifiez les jours, les crédits et le motif." },
      { status: 400 },
    );
  }
  const result = await adjustAccess({ ...parsed.data, adminId: admin.user.id });
  if (!result.ok) {
    return NextResponse.json({ error: result.error, code: result.code }, { status: result.status });
  }
  return NextResponse.json(result);
}
