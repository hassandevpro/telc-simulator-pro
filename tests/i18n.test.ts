/** Langues : français par défaut, dictionnaires complets, API dans la langue choisie. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { LEGAL_PAGES } from "@/config/legal";
import { PLAN_DEFINITIONS } from "@/config/plans";
import { DEFAULT_LOCALE, parseLocale, requestLocale } from "@/i18n/config";
import { account } from "@/i18n/messages/account";
import { auth } from "@/i18n/messages/auth";
import { center } from "@/i18n/messages/center";
import { common } from "@/i18n/messages/common";
import { email } from "@/i18n/messages/email";
import { faq } from "@/i18n/messages/faq";
import { landing } from "@/i18n/messages/landing";
import { preparation } from "@/i18n/messages/preparation";
import { system } from "@/i18n/messages/system";
import { pricing } from "@/i18n/messages/pricing";

const request = (cookie?: string, body: unknown = {}) =>
  new Request("http://localhost/api", {
    method: "POST",
    headers: { "Content-Type": "application/json", ...(cookie ? { cookie } : {}) },
    body: JSON.stringify(body),
  });

test("le français est la langue par défaut ; seule une langue connue est retenue", () => {
  assert.equal(DEFAULT_LOCALE, "fr");
  assert.equal(parseLocale(undefined), "fr");
  assert.equal(parseLocale("en"), "fr");
  assert.equal(parseLocale("de"), "de");
  assert.equal(requestLocale(request()), "fr");
  assert.equal(requestLocale(request("a=1; locale=de; b=2")), "de");
  assert.equal(requestLocale(request("autrelocale=de")), "fr");
});

/** Forme d'un dictionnaire : clés, longueurs de listes, aucun texte vide. */
function shape(value: unknown, path: string): string[] {
  if (typeof value === "string") {
    assert.ok(value.trim(), `texte vide : ${path}`);
    return [path];
  }
  if (typeof value === "function") return [path];
  return Object.entries(value as object).flatMap(([key, item]) => shape(item, `${path}.${key}`));
}

test("les deux langues ont exactement les mêmes textes", () => {
  for (const [name, dictionary] of Object.entries({ account, auth, center, common, email, faq, landing, preparation, pricing, system })) {
    assert.deepEqual(shape(dictionary.de, name), shape(dictionary.fr, name), name);
  }
});

test("chaque offre et chaque page légale a ses textes dans les deux langues", () => {
  for (const locale of ["fr", "de"] as const) {
    for (const plan of PLAN_DEFINITIONS) {
      assert.ok(pricing[locale].plans[plan.id].features.length > 0, `${locale} ${plan.id}`);
    }
    for (const page of LEGAL_PAGES) {
      assert.ok(common[locale].legal.links[page.href], `${locale} ${page.href}`);
    }
  }
});

test("une API répond en français par défaut, en allemand si le visiteur l'a choisi", async () => {
  const { POST } = await import("@/app/api/auth/password/reset/route");
  for (const [cookie, locale] of [[undefined, "fr"], ["locale=de", "de"]] as const) {
    const response = await POST(request(cookie, { token: "x", password: "1" }));
    assert.equal(response.status, 400);
    assert.equal((await response.json()).error, auth[locale].api.resetInvalidInput);
  }
});

test("les scénarios traduits suivent l'ordre du calcul", async () => {
  const { projectPassProbability } = await import("@/lib/scoring/pass-probability");
  const score = {
    objectivePoints: 100, writtenMaxPoints: 225, passThresholdRatio: 0.6,
    writing: { maxPoints: 45 },
  } as Parameters<typeof projectPassProbability>[0];
  const labels = projectPassProbability(score).scenarios.map((scenario) => scenario.label);
  assert.deepEqual(account.de.results.scenarios, labels);
});
