/** Référencement (robots, plan du site, adresse publique) et page d'erreur. */
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import test, { mock } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { LEGAL_PAGES } from "@/config/legal";
import { siteUrl } from "@/config/site";
import { allLessonSlugs } from "@/content/vorbereitung";
import { system } from "@/i18n/messages/system";

const state = { locale: "fr" as "fr" | "de" };
mock.module("@/i18n/LocaleProvider", { namedExports: { useLocale: () => state.locale } });
mock.module("@/i18n/server", { namedExports: { getLocale: async () => state.locale } });

test("adresse publique : APP_URL, sinon le domaine Vercel, sinon le poste local", () => {
  assert.equal(siteUrl({ APP_URL: "https://exemple.cm/", VERCEL_PROJECT_PRODUCTION_URL: "a.vercel.app" }), "https://exemple.cm");
  assert.equal(siteUrl({ VERCEL_PROJECT_PRODUCTION_URL: "a.vercel.app" }), "https://a.vercel.app");
  assert.equal(siteUrl({ APP_URL: "pas une adresse", VERCEL_PROJECT_PRODUCTION_URL: "a.vercel.app" }), "https://a.vercel.app");
  assert.equal(siteUrl({}), "http://localhost:3000");
});

test("plan du site : pages publiques et leçons, aucun espace privé", async () => {
  const sitemap = (await import("@/app/sitemap")).default;
  const paths = sitemap().map((entry) => new URL(entry.url).pathname);
  for (const path of ["/", "/pricing", "/vorbereitung", ...LEGAL_PAGES.map((p) => p.href), ...allLessonSlugs().map((s) => `/vorbereitung/${s}`)]) {
    assert.ok(paths.includes(path), path);
  }
  const robots = (await import("@/app/robots")).default;
  const rules = robots().rules as { disallow: string[] };
  for (const path of paths) {
    assert.ok(!rules.disallow.some((prefix) => path.startsWith(prefix)), `${path} listé mais interdit`);
  }
  for (const prefix of ["/api/", "/admin", "/dashboard", "/reset-password", "/session/"]) {
    assert.ok(rules.disallow.includes(prefix), prefix);
  }
});

test("une prévisualisation Vercel n'est pas indexable", async () => {
  const robots = (await import("@/app/robots")).default;
  const before = process.env.VERCEL_ENV;
  process.env.VERCEL_ENV = "preview";
  try {
    assert.deepEqual(robots().rules, { userAgent: "*", disallow: "/" });
  } finally {
    if (before === undefined) delete process.env.VERCEL_ENV;
    else process.env.VERCEL_ENV = before;
  }
});

test("les icônes du manifeste existent", async () => {
  const manifest = (await import("@/app/manifest")).default;
  for (const icon of manifest().icons ?? []) assert.ok(existsSync(`public${icon.src}`), icon.src);
});

for (const locale of ["fr", "de"] as const) {
  test(`page d'erreur ${locale} : réessai et référence, jamais le message technique`, async () => {
    state.locale = locale;
    const ErrorPage = (await import("@/app/error")).default;
    const error = Object.assign(new Error("SECRET_TECHNIQUE postgres://x"), { digest: "abc123" });
    const html = renderToStaticMarkup(createElement(ErrorPage, { error, retry: () => {} }));
    assert.ok(html.includes(system[locale].error.retry));
    assert.ok(html.includes("abc123"));
    assert.ok(!html.includes("SECRET_TECHNIQUE") && !html.includes("postgres://"));
  });

  test(`page introuvable ${locale}`, async () => {
    state.locale = locale;
    const NotFound = (await import("@/app/not-found")).default;
    const html = renderToStaticMarkup(await NotFound());
    assert.ok(html.includes(system[locale].notFound.title));
    assert.ok(html.includes('href="/"'));
  });
}
