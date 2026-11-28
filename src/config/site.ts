/** Adresse publique du site, pour les liens absolus (partage, plan du site). */
export function siteUrl(env: Record<string, string | undefined> = process.env): string {
  const vercel = env.VERCEL_PROJECT_PRODUCTION_URL;
  for (const candidate of [env.APP_URL, vercel ? `https://${vercel}` : undefined]) {
    try {
      if (candidate?.trim()) return new URL(candidate.trim()).origin;
    } catch {
      /* adresse invalide : on essaie la suivante */
    }
  }
  return "http://localhost:3000";
}
