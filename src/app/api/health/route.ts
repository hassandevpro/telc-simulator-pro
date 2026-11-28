import { NextResponse } from "next/server";
import { hasCronSecret } from "@/lib/cron-auth";
import { databaseResponds, settingProblems } from "@/lib/health";

export const dynamic = "force-dynamic";

/**
 * État du service, pour une surveillance extérieure : 200 si tout va bien,
 * 503 sinon. Les noms des réglages en cause ne sont donnés qu'avec
 * CRON_SECRET ; les valeurs ne sortent jamais.
 */
export async function GET(request: Request) {
  const database = await databaseResponds();
  const problems = settingProblems();
  const configured = problems.missing.length === 0 && problems.forbidden.length === 0;
  const healthy = database && configured;

  return NextResponse.json(
    {
      status: healthy ? "ok" : "degraded",
      checks: {
        database: database ? "ok" : "error",
        config: configured ? "ok" : "incomplete",
      },
      ...(hasCronSecret(request) ? { settings: problems } : {}),
    },
    { status: healthy ? 200 : 503, headers: { "Cache-Control": "no-store" } },
  );
}
