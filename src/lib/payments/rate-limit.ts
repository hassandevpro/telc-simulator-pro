import "server-only";
import { NextResponse } from "next/server";
import { enforceRateLimit } from "@/lib/rate-limit-shared";

/**
 * Limite les initiations de paiement d'un compte, tous prestataires
 * confondus : chaque initiation Mobile Money peut faire sonner le téléphone
 * du numéro saisi. Renvoie la réponse 429, ou null si la demande passe.
 */
export async function paymentRateLimit(
  userId: string,
  message: string,
): Promise<NextResponse | null> {
  const limited = await enforceRateLimit(`pay:user:${userId}`, 10, 15 * 60_000);
  if (limited.allowed) return null;
  return NextResponse.json(
    { error: message },
    { status: 429, headers: { "Retry-After": String(limited.retryAfterSeconds) } },
  );
}
