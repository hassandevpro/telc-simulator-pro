import "server-only";
import { db } from "@/lib/db";

/** Sans eux, la vente ou l'accès aux examens ne fonctionne pas en production. */
export const REQUIRED_SETTINGS = [
  "APP_URL",
  "AUTH_SECRET",
  "CAMERPAY_API_TOKEN",
  "CAMERPAY_WEBHOOK_SECRET",
  "CRON_SECRET",
  "DATABASE_URL",
  "EMAIL_FROM",
  "NEXT_PUBLIC_SUPABASE_ANON_KEY",
  "NEXT_PUBLIC_SUPABASE_URL",
  "OM_RECEIVER_NUMBER",
  "RESEND_API_KEY",
  "SUPABASE_SERVICE_ROLE_KEY",
] as const;

/** Sa seule présence exposerait la clé de service au navigateur. */
const FORBIDDEN_SETTING = "NEXT_PUBLIC_SUPABASE_SERVICE_ROLE_KEY";

const DATABASE_TIMEOUT_MS = 3_000;

/** Noms des réglages absents ou interdits. Aucune valeur n'est renvoyée. */
export function settingProblems(env: Record<string, string | undefined> = process.env) {
  return {
    missing: REQUIRED_SETTINGS.filter((name) => !env[name]?.trim()),
    forbidden: env[FORBIDDEN_SETTING] ? [FORBIDDEN_SETTING] : [],
  };
}

export async function databaseResponds(timeoutMs = DATABASE_TIMEOUT_MS): Promise<boolean> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    await Promise.race([
      db.$queryRaw`SELECT 1`,
      new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error("délai dépassé")), timeoutMs);
      }),
    ]);
    return true;
  } catch (cause) {
    // Seul le type d'erreur est journalisé : le message peut citer la connexion.
    console.error("[health] base injoignable :", cause instanceof Error ? cause.name : "erreur");
    return false;
  } finally {
    clearTimeout(timer);
  }
}
