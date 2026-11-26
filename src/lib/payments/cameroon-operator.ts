/**
 * Devine l'opérateur d'un mobile camerounais d'après son préfixe. Module pur,
 * utilisable dans le navigateur.
 *
 * INDICATION SEULEMENT, JAMAIS UN REFUS : le Cameroun applique la portabilité
 * des numéros et les sources publiques divergent sur certaines tranches. Un
 * préfixe ne prouve pas quel opérateur détient le compte Mobile Money.
 * Tranches retenues : Orange 69 et 655–659 ; MTN 67, 68 et 650–654.
 */
export type CameroonOperator = "orange" | "mtn";

/** 9 chiffres sans indicatif, ou null si la saisie n'a pas encore cette forme. */
export function localCameroonDigits(raw: string): string | null {
  let digits = raw.replace(/\D/g, "");
  if (digits.startsWith("00")) digits = digits.slice(2);
  if (digits.startsWith("237")) digits = digits.slice(3);
  return /^6\d{8}$/.test(digits) ? digits : null;
}

export function guessCameroonOperator(raw: string): CameroonOperator | null {
  const digits = localCameroonDigits(raw);
  if (!digits) return null;
  if (/^(69|65[5-9])/.test(digits)) return "orange";
  if (/^(67|68|65[0-4])/.test(digits)) return "mtn";
  return null;
}
