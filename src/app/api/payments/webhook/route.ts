import { createHmac, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { validateOrder } from "@/lib/entitlements";

/**
 * Point d'entrée d'un FUTUR agrégateur de paiement (CamerPay garde sa propre
 * route). Aucun fournisseur n'est codé ici.
 *
 * Fermé tant que PAYMENT_WEBHOOK_SECRET n'est pas défini.
 *
 * TODO (au branchement du fournisseur), AVANT de définir le secret :
 *  1. adapter verifySignature() à son format (en-tête, algorithme, horodatage
 *     anti-rejeu) — l'implémentation actuelle est un HMAC-SHA256 hexadécimal
 *     du corps brut, lu dans « x-signature » ;
 *  2. adapter le schéma du corps ;
 *  3. relire la transaction CHEZ le fournisseur (comme CamerPay) : une
 *     signature valide ne prouve pas à elle seule que l'argent est reçu.
 *
 * Idempotent : validate_order ne crée qu'un droit d'accès par commande.
 */
function verifySignature(body: string, signature: string | null, secret: string): boolean {
  if (!signature) return false;
  const expected = Buffer.from(createHmac("sha256", secret).update(body).digest("hex"));
  const provided = Buffer.from(signature);
  return provided.length === expected.length && timingSafeEqual(provided, expected);
}

const payload = z.object({
  reference: z.string().min(1).max(60),
  transactionId: z.string().min(4).max(80),
  amountXaf: z.number().int().positive(),
  status: z.literal("paid"),
});

export async function POST(request: Request) {
  const secret = process.env.PAYMENT_WEBHOOK_SECRET;
  if (!secret) return NextResponse.json({ error: "Désactivé." }, { status: 503 });

  const body = await request.text();
  if (!verifySignature(body, request.headers.get("x-signature"), secret)) {
    return NextResponse.json({ error: "Signature invalide." }, { status: 401 });
  }
  let json: unknown = null;
  try {
    json = JSON.parse(body);
  } catch {
    /* corps illisible : refusé ci-dessous */
  }
  const parsed = payload.safeParse(json);
  if (!parsed.success) return NextResponse.json({ error: "Corps invalide." }, { status: 400 });

  const { reference, transactionId, amountXaf } = parsed.data;
  const order = await db.order.findUnique({
    where: { reference },
    select: { id: true, amountXaf: true, status: true },
  });
  if (!order) return NextResponse.json({ error: "Commande inconnue." }, { status: 404 });
  if (order.status === "paid") return NextResponse.json({ ok: true });
  if (amountXaf < order.amountXaf) {
    return NextResponse.json({ error: "Montant insuffisant." }, { status: 422 });
  }
  await db.order.updateMany({
    where: { id: order.id, status: { not: "paid" } },
    data: { paymentReference: transactionId.toUpperCase() },
  });
  await validateOrder(order.id, null);
  return NextResponse.json({ ok: true });
}
