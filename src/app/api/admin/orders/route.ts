import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/lib/admin-guard";
import { db } from "@/lib/db";
import { refundOrder, rejectOrder, validateOrder } from "@/lib/entitlements";

/**
 * Commandes : liste et décisions. Rôle relu en base ici (requireAdmin) ET
 * revérifié par les fonctions SQL.
 */
const STATUSES = ["pending", "paid", "rejected", "refunded"] as const;
const forbidden = () => NextResponse.json({ error: "Accès refusé." }, { status: 403 });

export async function GET(request: Request) {
  if (!(await requireAdmin())) return forbidden();
  const status = new URL(request.url).searchParams.get("status");
  const orders = await db.order.findMany({
    where: STATUSES.includes(status as (typeof STATUSES)[number]) ? { status: status! } : {},
    orderBy: [{ proofSubmittedAt: { sort: "desc", nulls: "last" } }, { createdAt: "desc" }],
    take: 200,
    include: {
      user: { select: { name: true, email: true, phone: true } },
      pack: { select: { name: true, level: true } },
      entitlement: { select: { expiresAt: true, revoked: true } },
    },
  });
  return NextResponse.json({ orders });
}

const decision = z.object({
  orderId: z.string().min(1).max(200),
  action: z.enum(["validate", "reject", "refund"]),
});

const MESSAGES: Record<string, string> = {
  ORDER_NOT_FOUND: "Commande introuvable.",
  ORDER_REFUNDED: "Commande déjà remboursée.",
  ORDER_NOT_PENDING: "Seule une commande en attente peut être rejetée.",
  ORDER_NOT_PAID: "Seule une commande payée peut être remboursée.",
  NOT_ADMIN: "Accès refusé.",
};

export async function POST(request: Request) {
  const admin = await requireAdmin();
  const adminId = admin?.user?.id;
  if (!adminId) return forbidden();
  const parsed = decision.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Demande invalide." }, { status: 400 });
  }
  const { orderId, action } = parsed.data;
  try {
    if (action === "validate") await validateOrder(orderId, adminId);
    else if (action === "reject") await rejectOrder(orderId, adminId);
    else await refundOrder(orderId, adminId);
  } catch (cause) {
    const text = cause instanceof Error ? cause.message : String(cause);
    const code = Object.keys(MESSAGES).find((key) => text.includes(key));
    if (code) return NextResponse.json({ error: MESSAGES[code] }, { status: 409 });
    // Index unique : ID de transaction déjà utilisé par une commande payée.
    if (text.includes("Order_paymentReference_paid_key")) {
      return NextResponse.json(
        { error: "Cet ID de transaction a déjà payé une autre commande." },
        { status: 409 },
      );
    }
    console.error("[admin/orders]", cause);
    return NextResponse.json({ error: "Opération impossible." }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
