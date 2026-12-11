import { permanentRedirect } from "next/navigation";

/** Ancienne adresse des tarifs : les liens existants mènent aux packs. */
export default function PricingPage() {
  permanentRedirect("/packs");
}
