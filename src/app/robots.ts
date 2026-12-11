import type { MetadataRoute } from "next";
import { siteUrl } from "@/config/site";

/** Espaces privés. Ce fichier n'est qu'une consigne : l'accès est contrôlé ailleurs. */
const PRIVATE = [
  "/api/",
  "/admin",
  "/audio-check",
  "/checkout",
  "/dashboard",
  "/orders",
  "/payment/",
  "/reset-password",
  "/results",
  "/session/",
];

export default function robots(): MetadataRoute.Robots {
  // Les déploiements de prévisualisation ne doivent pas être indexés.
  if (process.env.VERCEL_ENV === "preview") {
    return { rules: { userAgent: "*", disallow: "/" } };
  }
  return {
    rules: { userAgent: "*", allow: "/", disallow: PRIVATE },
    sitemap: `${siteUrl()}/sitemap.xml`,
  };
}
