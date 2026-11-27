import { NextResponse } from "next/server";
import { z } from "zod";
import { clientIp } from "@/lib/rate-limit";
import { enforceRateLimit } from "@/lib/rate-limit-shared";
import { requestPasswordReset } from "@/lib/password-reset";
import { defer } from "@/lib/defer";
import { requestLocale } from "@/i18n/config";
import { auth } from "@/i18n/messages/auth";

const schema = z.object({ email: z.email().max(200) });

export async function POST(request: Request) {
  const locale = requestLocale(request);
  const t = auth[locale].api;
  const byIp = await enforceRateLimit(`forgot:ip:${clientIp(request)}`, 20, 60 * 60_000);
  if (!byIp.allowed) {
    return NextResponse.json(
      { error: t.tooMany },
      { status: 429, headers: { "Retry-After": String(byIp.retryAfterSeconds) } },
    );
  }
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: t.invalidEmail }, { status: 400 });
  }
  const email = parsed.data.email.toLowerCase();

  // Au-delà de 3 e-mails par heure et par adresse, on n'envoie plus rien,
  // sans le dire : la réponse ne varie pas.
  const byEmail = await enforceRateLimit(`forgot:email:${email}`, 3, 60 * 60_000);
  if (byEmail.allowed) {
    // L'origine vient de APP_URL si elle est définie : le lien ne dépend alors
    // pas de l'en-tête Host de la requête.
    const origin = (process.env.APP_URL || new URL(request.url).origin).replace(/\/+$/, "");
    await defer(() => requestPasswordReset(email, origin, locale));
  }
  // Réponse unique, que le compte existe ou non.
  return NextResponse.json({ ok: true, message: t.forgotSent });
}
