import "server-only";
import { timingSafeEqual } from "node:crypto";

/**
 * « Authorization: Bearer CRON_SECRET » (envoyé par Vercel aux tâches
 * planifiées). Sans secret configuré, tout appel est refusé.
 */
export function hasCronSecret(request: Request): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const provided = Buffer.from(request.headers.get("authorization") ?? "");
  const expected = Buffer.from(`Bearer ${secret}`);
  return provided.length === expected.length && timingSafeEqual(provided, expected);
}
