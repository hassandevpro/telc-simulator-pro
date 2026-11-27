import { NextResponse } from "next/server";
import { z } from "zod";
import { clientIp } from "@/lib/rate-limit";
import { enforceRateLimit } from "@/lib/rate-limit-shared";
import { resetPassword } from "@/lib/password-reset";
import { requestLocale } from "@/i18n/config";
import { auth } from "@/i18n/messages/auth";

const schema = z.object({
  token: z.string().regex(/^[0-9a-f]{64}$/),
  password: z.string().min(8).max(200),
});

export async function POST(request: Request) {
  const t = auth[requestLocale(request)].api;
  const limited = await enforceRateLimit(`reset:ip:${clientIp(request)}`, 20, 15 * 60_000);
  if (!limited.allowed) {
    return NextResponse.json(
      { error: t.tooMany },
      { status: 429, headers: { "Retry-After": String(limited.retryAfterSeconds) } },
    );
  }
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: t.resetInvalidInput },
      { status: 400 },
    );
  }
  if (!(await resetPassword(parsed.data.token, parsed.data.password))) {
    return NextResponse.json(
      { error: t.resetInvalidLink },
      { status: 400 },
    );
  }
  return NextResponse.json({ ok: true });
}
