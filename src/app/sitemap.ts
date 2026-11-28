import type { MetadataRoute } from "next";
import { LEGAL_PAGES } from "@/config/legal";
import { siteUrl } from "@/config/site";
import { allLessonSlugs } from "@/content/vorbereitung";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = siteUrl();
  return [
    "/",
    "/pricing",
    "/vorbereitung",
    ...allLessonSlugs().map((slug) => `/vorbereitung/${slug}`),
    ...LEGAL_PAGES.map((page) => page.href),
  ].map((path) => ({ url: `${base}${path}` }));
}
