import "server-only";
import { createHash } from "node:crypto";
import { rateLimit, type RateLimitResult } from "@/lib/rate-limit";

/**
 * Limitation de débit PARTAGÉE entre toutes les instances (Upstash Redis, API
 * REST, sans dépendance). Fenêtre fixe.
 *
 * Variables (serveur uniquement) : UPSTASH_REDIS_REST_URL et
 * UPSTASH_REDIS_REST_TOKEN, ou KV_REST_API_URL et KV_REST_API_TOKEN (noms
 * posés par l'intégration Vercel). Sans elles, ou si Upstash est
 * injoignable, on retombe sur le limiteur EN MÉMOIRE : une panne du compteur
 * ne doit pas empêcher les clients de se connecter ni de payer, et chaque
 * instance reste protégée contre les rafales.
 *
 * Les clés sont hachées : aucune adresse e-mail ni IP n'est envoyée en clair.
 */
const TIMEOUT_MS = 2_000;

function upstash(): { url: string; token: string } | null {
  const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
  return url && token ? { url: url.replace(/\/+$/, ""), token } : null;
}

export async function enforceRateLimit(
  key: string,
  limit: number,
  windowMs: number,
): Promise<RateLimitResult> {
  const config = upstash();
  if (!config) return rateLimit(key, limit, windowMs);
  const redisKey = `rl:${createHash("sha256").update(key).digest("hex")}`;
  try {
    const response = await fetch(`${config.url}/pipeline`, {
      method: "POST",
      headers: { Authorization: `Bearer ${config.token}` },
      // SET NX pose la fenêtre (et son expiration) une seule fois ; INCR
      // compte ensuite sans jamais la prolonger.
      body: JSON.stringify([
        ["SET", redisKey, "0", "PX", String(windowMs), "NX"],
        ["INCR", redisKey],
        ["PTTL", redisKey],
      ]),
      cache: "no-store",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const results = (await response.json()) as { result?: unknown; error?: string }[];
    const count = Number(results[1]?.result);
    const ttl = Number(results[2]?.result);
    if (!Number.isFinite(count) || count < 1) throw new Error("réponse inattendue");
    return {
      allowed: count <= limit,
      retryAfterSeconds: Math.max(1, Math.ceil((ttl > 0 ? ttl : windowMs) / 1000)),
    };
  } catch (cause) {
    console.error(
      "[rate-limit] Upstash indisponible, repli en mémoire :",
      cause instanceof Error ? cause.message : "erreur inconnue",
    );
    return rateLimit(key, limit, windowMs);
  }
}
