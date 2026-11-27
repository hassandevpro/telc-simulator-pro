/** Accueil : démo en évidence, prix de la configuration, promesses vérifiables. */
import { test, mock } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { PLAN_CREDITS } from "@/config/credits";
import { PLAN_PRICES } from "@/config/pricing";
import { common } from "@/i18n/messages/common";
import { faq } from "@/i18n/messages/faq";
import { landing } from "@/i18n/messages/landing";
import { formatAmountFr } from "@/lib/payments/payment-state";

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
  test(`${locale} : bouton démo, prix en FCFA facturés par le serveur, MTN annoncé indisponible`, async () => {
    state.locale = locale;
    state.userId = null;
    const page = await html();
    assert.ok(page.includes('href="/register?demo=1"'));
    assert.ok(page.includes(landing[locale].tryDemo));
    for (const plan of ["STUDENT", "PREMIUM"] as const) {
      assert.ok(page.includes(formatAmountFr(PLAN_PRICES[plan].xaf, "XAF")), plan);
      assert.ok(page.includes(landing[locale].creditsIncluded(PLAN_CREDITS[plan])), plan);
    }
    assert.ok(page.includes(landing[locale].soon), "MTN ne doit pas paraître disponible");
    assert.ok(page.includes("https://wa.me/"));
  });
}

test("un visiteur connecté va à ses examens", async () => {
  state.locale = "fr";
  state.userId = "u1";
  const page = await html();
  assert.ok(page.includes('href="/dashboard"'));
  assert.ok(!page.includes("/register?demo=1"));
});

for (const locale of ["fr", "de"] as const) {
  test(`FAQ ${locale} : langue déclarée, valeurs de la configuration, liens utiles`, async () => {
    state.locale = locale;
    const Page = (await import("@/app/(marketing)/faq/page")).default;
    const page = renderToStaticMarkup(await Page());
    assert.ok(page.includes(`<article lang="${locale}"`));
    assert.ok(page.includes(faq[locale].title));
    assert.ok(page.includes(String(PLAN_PRICES.STUDENT.durationDays)));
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
