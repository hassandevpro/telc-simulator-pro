/** Page de vente : packs de la configuration, aucune offre gratuite. */
import { test, mock } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { GUARANTEE, INDEPENDENCE_NOTICE, PACK_TIERS, formatXaf } from "@/config/packs";
import { common } from "@/i18n/messages/common";
import { faq } from "@/i18n/messages/faq";

const state = { locale: "fr" as "fr" | "de", userId: null as string | null };
mock.module("@/i18n/server", { namedExports: { getLocale: async () => state.locale } });
mock.module("@/lib/auth", {
  namedExports: { auth: async () => (state.userId ? { user: { id: state.userId } } : null) },
});

async function html() {
  const Page = (await import("@/app/(marketing)/page")).default;
  return renderToStaticMarkup(await Page());
}

for (const locale of ["fr", "de"] as const) {
  test(`${locale} : packs de la configuration, mentions obligatoires, aucune offre gratuite`, async () => {
    state.locale = locale;
    state.userId = null;
    const page = await html();
    for (const pack of PACK_TIERS) {
      assert.ok(page.includes(formatXaf(pack.priceXaf)), pack.tier);
      assert.ok(page.includes(`/register?pack=${pack.tier}_b2`), pack.tier);
    }
    assert.ok(page.includes(GUARANTEE[locale].slice(0, 20)));
    assert.ok(page.includes(INDEPENDENCE_NOTICE[locale].slice(0, 20)));
    assert.ok(page.includes('href="#packs"') && page.includes('id="packs"'));
    assert.ok(!/gratuit|kostenlos|demo|crédits|credits/i.test(page.replace(/<[^>]*>/g, " ")));
    assert.ok(page.includes("https://wa.me/"));
  });
}

test("un visiteur connecté va au paiement et à ses examens", async () => {
  state.locale = "fr";
  state.userId = "u1";
  const page = await html();
  assert.ok(page.includes('href="/dashboard"'));
  assert.ok(page.includes('href="/checkout/essentiel_b2"'));
});

for (const locale of ["fr", "de"] as const) {
  test(`FAQ ${locale} : langue déclarée, garantie de la configuration, liens utiles`, async () => {
    state.locale = locale;
    const Page = (await import("@/app/(marketing)/faq/page")).default;
    const page = renderToStaticMarkup(await Page());
    assert.ok(page.includes(`<article lang="${locale}"`));
    assert.ok(page.includes(faq[locale].title));
    assert.ok(page.includes(GUARANTEE[locale].slice(0, 20)));
    assert.ok(page.includes(common[locale].footer.notAffiliated.slice(0, 20)));
    assert.ok(page.includes('href="/contact"') && page.includes('href="/forgot-password"'));
  });
}

test("les deux images d'aperçu annoncées existent", async () => {
  state.userId = null;
  const page = await html();
  for (const name of ["examen-mobile.webp", "examen-desktop.webp"]) {
    assert.ok(page.includes(`/apercu/${name}`), name);
    assert.ok(existsSync(`public/apercu/${name}`), name);
  }
});
