import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { openOrder, parseExamDate, sellablePack } from "@/lib/orders";
import { paymentRateLimit } from "@/lib/payments/rate-limit";
import { requestLocale } from "@/i18n/config";
import { packs } from "@/i18n/messages/packs";

/**
 * Ouvre une commande à payer par Orange Money (validation manuelle). Le client
 * ne choisit que le pack et la date d'examen : montant et statut sont posés
 * par le serveur.
 */
const schema = z.object({ packId: z.string().max(40), examDate: z.string().max(10).optional() });

export async function POST(request: Request) {
  const t = packs[requestLocale(request)].api;
  const userId = (await auth())?.user?.id;
  if (!userId) return NextResponse.json({ error: t.notSignedIn }, { status: 401 });
  const limited = await paymentRateLimit(userId, t.tooMany);
  if (limited) return limited;

  const parsed = schema.safeParse(await request.json().catch(() => null));
  const pack = parsed.success ? await sellablePack(parsed.data.packId) : null;
  if (!parsed.success || !pack) {
    return NextResponse.json({ error: t.packUnavailable }, { status: 400 });
  }
  const order = await openOrder({
    userId,
    pack,
    paymentMethod: "orange_money",
    examDate: parseExamDate(parsed.data.examDate),
  });
  return NextResponse.json({ reference: order.reference });
}
