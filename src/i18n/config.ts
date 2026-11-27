/**
 * Langues du site. Le français est la langue par défaut ; l'allemand est un
 * choix du visiteur, gardé dans un cookie. Les adresses ne changent donc pas :
 * ni les retours de paiement ni les liens envoyés par e-mail.
 * L'EXAMEN reste toujours en allemand : il n'utilise pas ces dictionnaires.
 */
export const LOCALES = ["fr", "de"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "fr";
export const LOCALE_COOKIE = "locale";

export function parseLocale(value: string | null | undefined): Locale {
  return (LOCALES as readonly string[]).includes(value ?? "")
    ? (value as Locale)
    : DEFAULT_LOCALE;
}

/** Langue d'une requête d'API, d'après son en-tête Cookie. */
export function requestLocale(request: Request): Locale {
  const match = (request.headers.get("cookie") ?? "").match(
    new RegExp(`(?:^|;\\s*)${LOCALE_COOKIE}=([^;]*)`),
  );
  return parseLocale(match?.[1]);
}

/** Étiquette BCP 47 pour les dates et les nombres. */
export const INTL_TAG: Record<Locale, string> = { fr: "fr-FR", de: "de-DE" };
