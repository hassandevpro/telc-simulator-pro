import { localCameroonDigits } from "@/lib/payments/cameroon-operator";

/**
 * Lien WhatsApp vers un client, message prérempli. Null si le numéro n'est pas
 * un mobile camerounais ni un numéro international écrit avec « + ».
 */
export function customerWhatsappLink(phone: string | null, message: string): string | null {
  if (!phone) return null;
  const local = localCameroonDigits(phone);
  const digits = local
    ? `237${local}`
    : phone.trim().startsWith("+")
      ? phone.replace(/\D/g, "")
      : "";
  return /^\d{8,15}$/.test(digits)
    ? `https://wa.me/${digits}?text=${encodeURIComponent(message)}`
    : null;
}
