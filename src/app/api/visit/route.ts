import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { db } from "@/lib/db";

export const runtime = "nodejs";

const BOT = /bot|crawl|spider|slurp|preview|facebookexternalhit|headless|lighthouse|monitor|curl|wget/i;

/**
 * Compte une visite (visiteur unique par jour, sans cookie).
 * L'empreinte = sha256(IP + navigateur + jour + secret) : non réversible,
 * et différente chaque jour (pas de suivi d'un jour à l'autre).
 */
export async function POST(req: Request) {
  const ua = req.headers.get("user-agent") ?? "";
  if (!ua || BOT.test(ua)) return new NextResponse(null, { status: 204 });
  const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0]?.trim() ?? "";
  const today = new Date().toISOString().slice(0, 10);
  const hash = createHash("sha256")
    .update(`${ip}|${ua}|${today}|${process.env.AUTH_SECRET ?? ""}`)
    .digest("hex")
    .slice(0, 32);
  try {
    await db.$executeRaw`INSERT INTO "VisitDay" ("day","hash","views") VALUES (${today}::date, ${hash}, 1)
      ON CONFLICT ("day","hash") DO UPDATE SET "views" = "VisitDay"."views" + 1`;
  } catch {
    // Le compteur ne doit jamais gêner le site.
  }
  return new NextResponse(null, { status: 204 });
}
