import { NextResponse } from "next/server";
import { hasCronSecret } from "@/lib/cron-auth";
import { sendRenewalReminders } from "@/lib/renewal-reminders";

export const maxDuration = 60;

/** Tâche planifiée quotidienne (vercel.json), protégée par CRON_SECRET. */
export async function GET(request: Request) {
  if (!hasCronSecret(request)) {
    return NextResponse.json({ error: "Non autorisé." }, { status: 401 });
  }
  // Sans clé, rien ne partirait : ne surtout pas marquer les relances envoyées.
  if (!process.env.RESEND_API_KEY) {
    return NextResponse.json({ error: "E-mail non configuré : aucune relance." }, { status: 503 });
  }
  return NextResponse.json(await sendRenewalReminders());
}
