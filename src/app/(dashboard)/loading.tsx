import { system } from "@/i18n/messages/system";
import { getLocale } from "@/i18n/server";

export default async function Loading() {
  return (
    <p role="status" className="py-10 text-center text-[14px] text-muted">
      {system[await getLocale()].loading}
    </p>
  );
}
