/**
 * Le seed crée des comptes de démonstration dont les mots de passe sont écrits
 * dans le dépôt : il ne doit jamais toucher une base distante par accident.
 */
const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]"]);

export function assertSeedTarget(databaseUrl: string | undefined): void {
  let host = "";
  try {
    const url = new URL(databaseUrl ?? "");
    // `?host=` remplace l'hôte de l'URL pour le pilote PostgreSQL.
    host = url.searchParams.get("host") ?? url.hostname;
  } catch {
    /* URL absente ou illisible : refus ci-dessous */
  }
  if (!LOCAL_HOSTS.has(host)) {
    // Le message ne reprend jamais l'URL : elle contient le mot de passe.
    throw new Error(
      "Seed refusé : DATABASE_URL ne désigne pas une base locale. Ce script crée des comptes de démonstration au mot de passe public.",
    );
  }
}
