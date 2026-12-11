import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { submitProof } from "@/lib/orders";
import { alertPaymentProblem } from "@/lib/alerts";
import { normalizeCameroonMsisdn } from "@/lib/payments/camerpay";
import { paymentRateLimit } from "@/lib/payments/rate-limit";
import { requestLocale } from "@/i18n/config";
import { packs } from "@/i18n/messages/packs";

/**
 * Numéro payeur + ID de transaction Orange Money. N'active rien : la commande
 * reste « pending » jusqu'à la validation par un administrateur.
 */
const schema = z.object({
  phone: z.string().min(6).max(25),
  transactionId: z.string().trim().regex(/^[A-Za-z0-9.\-]{6,40}$/),
});

export async function POST(
  request: Request,
  { params }: { params: Promise<{ reference: string }> },
) {
  const t = packs[requestLocale(request)].api;
  const userId = (await auth())?.user?.id;
  if (!userId) return NextResponse.json({ error: t.notSignedIn }, { status: 401 });
  const limited = await paymentRateLimit(userId, t.tooMany);
  if (limited) return limited;

  const parsed = schema.safeParse(await request.json().catch(() => null));
  const payerPhone = parsed.success ? normalizeCameroonMsisdn(parsed.data.phone) : null;
  if (!parsed.success || !payerPhone) {
    return NextResponse.json({ error: t.invalidProof }, { status: 400 });
  }
  const { reference } = await params;
  const outcome = await submitProof({
    userId,
    reference,
    payerPhone,
    transactionId: parsed.data.transactionId,
  });
  if (outcome === "duplicate") {
    return NextResponse.json({ error: t.duplicate }, { status: 409 });
  }
  if (outcome === "not-found") {
    return NextResponse.json({ error: t.orderNotFound }, { status: 404 });
  }
  await alertPaymentProblem("preuve-manuelle", reference);
  return NextResponse.json({ ok: true });
}
