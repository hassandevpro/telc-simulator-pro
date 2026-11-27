/**
 * En-têtes de sécurité appliqués à toutes les réponses (next.config.ts).
 *
 * Origines autorisées au NAVIGATEUR — tout nouveau service chargé côté client
 * (mesure d'audience, Sentry, widget de paiement…) doit être ajouté ici,
 * sinon le navigateur le bloque :
 *  - Supabase Storage : lecture des audios (URL signées) et envoi par
 *    l'administration ;
 *  - Google : redirection du formulaire de connexion (form-action).
 * Stripe, CamerPay et Flutterwave sont atteints par une redirection complète
 * de la page, que la politique ne restreint pas ; ElevenLabs et Resend ne sont
 * appelés que par le serveur. Aucun n'a donc besoin d'autorisation ici.
 *
 * `'unsafe-inline'` pour les scripts : Next.js insère des scripts en ligne.
 * S'en passer exigerait un nonce et le rendu dynamique de chaque page (guide
 * « Content Security Policy » de Next.js). La politique limite donc les
 * origines, l'encadrement et les envois de formulaires, mais ne bloque pas à
 * elle seule une injection de script en ligne.
 */

export function contentSecurityPolicy(options: {
  supabaseUrl?: string;
  dev?: boolean;
}): string {
  const supabase = ["https://*.supabase.co", originOf(options.supabaseUrl)].filter(
    (value, index, all): value is string => Boolean(value) && all.indexOf(value) === index,
  );
  const directives: Record<string, string[]> = {
    "default-src": ["'self'"],
    // Développement : React a besoin d'eval et le rechargement à chaud d'un WebSocket.
    "script-src": ["'self'", "'unsafe-inline'", ...(options.dev ? ["'unsafe-eval'"] : [])],
    "style-src": ["'self'", "'unsafe-inline'"],
    "img-src": ["'self'", "data:", "blob:"],
    "font-src": ["'self'"],
    "media-src": ["'self'", "blob:", ...supabase],
    "connect-src": ["'self'", ...supabase, ...(options.dev ? ["ws:"] : [])],
    "frame-src": ["'none'"],
    "object-src": ["'none'"],
    "base-uri": ["'self'"],
    "form-action": ["'self'", "https://accounts.google.com"],
    "frame-ancestors": ["'none'"],
  };
  return Object.entries(directives)
    .map(([name, values]) => `${name} ${values.join(" ")}`)
    .join("; ");
}

function originOf(url: string | undefined): string | null {
  try {
    return url ? new URL(url).origin : null;
  } catch {
    return null;
  }
}

export function securityHeaders(options: { supabaseUrl?: string; dev?: boolean }) {
  return [
    { key: "Content-Security-Policy", value: contentSecurityPolicy(options) },
    { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    // Doublon de frame-ancestors pour les anciens navigateurs.
    { key: "X-Frame-Options", value: "DENY" },
    {
      key: "Permissions-Policy",
      value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
    },
  ];
}
