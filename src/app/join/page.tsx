import { JoinCenter } from "@/components/center/JoinCenter";
import { LanguageSwitcher } from "@/i18n/LanguageSwitcher";

/** Adhésion à un centre par saisie manuelle de la clé d'invitation. */
export default function JoinPage() {
  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <div className="mb-4 flex justify-end">
        <LanguageSwitcher />
      </div>
      <JoinCenter />
    </div>
  );
}
