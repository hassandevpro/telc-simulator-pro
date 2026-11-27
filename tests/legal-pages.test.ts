/**
 * Pages légales : chaque lien du pied de page existe, les textes reprennent la
 * configuration réellement facturée, et rien n'est inventé pour l'éditeur.
 */
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test, { mock } from "node:test";
import type { ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { PLAN_CREDITS } from "@/config/credits";
import { LEGAL_FIELDS, LEGAL_INFO, LEGAL_PAGES, missingLegalFields } from "@/config/legal";
import { PLAN_DEFINITIONS } from "@/config/plans";
import { PLAN_PRICES } from "@/config/pricing";

// Hors requête, pas de cookie : un visiteur sans préférence reçoit le français.
mock.module("@/i18n/server", { namedExports: { getLocale: async () => "fr" } });

async function html(route: string): Promise<string> {
  const page = (await import(`../src/app/(marketing)${route}/page`)) as {
    default: () => ReactElement | Promise<ReactElement>;
  };
  // Entités et espaces insécables ramenés à du texte simple.
  return renderToStaticMarkup(await page.default())
    .replace(/<!-- -->/g, "")
    .replace(/&#x27;/g, "'")
    .replace(/[  ]/g, " ");
}

test("chaque lien du pied de page a sa page, et elle se rend en français", async () => {
  for (const { href } of LEGAL_PAGES) {
    assert.ok(existsSync(`src/app/(marketing)${href}/page.tsx`), `page absente : ${href}`);
    assert.match(await html(href), /<article lang="fr"/, href);
  }
});

test("les CGV annoncent les prix et crédits réellement configurés", async () => {
  const terms = await html("/cgv");
  for (const plan of ["STUDENT", "PREMIUM"] as const) {
    const price = PLAN_PRICES[plan].xaf.toLocaleString("fr-FR").replace(/[  ]/g, " ");
    assert.ok(terms.includes(price), `prix ${plan} absent`);
    assert.ok(terms.includes(`${PLAN_CREDITS[plan]} crédits`), `crédits ${plan} absents`);
  }
  assert.match(terms, /non affilié à telc gGmbH/);
});

test("remboursement : débit au démarrage, restitution manuelle, accès limité", async () => {
  const refund = await html("/remboursement");
  assert.match(refund, /débité au démarrage du chronomètre/);
  assert.match(refund, /ce n’est pas\s+automatique/);
  assert.ok(refund.includes(`${PLAN_PRICES.STUDENT.durationDays} jours`));
});

test("les prix affichés sur /pricing sont ceux que le serveur facture", () => {
  for (const definition of PLAN_DEFINITIONS) {
    if (definition.id === "CENTER") continue;
    assert.equal(
      Number(definition.price.replace(/\D/g, "")),
      PLAN_PRICES[definition.id].xaf,
      definition.id,
    );
  }
});

test("une information d'éditeur manquante est visible, jamais inventée", async () => {
  const notice = await html("/mentions-legales");
  for (const field of missingLegalFields()) {
    if (["publisherName", "address", "contactEmail"].includes(field)) {
      assert.ok(notice.includes(`[à compléter : ${LEGAL_FIELDS[field]}`), field);
    }
  }
  assert.deepEqual(Object.keys(LEGAL_INFO).sort(), Object.keys(LEGAL_FIELDS).sort());
});

test("plus d'adresse fictive ni de mention « aucun paiement en ligne »", () => {
  const plans = readFileSync("src/config/plans.ts", "utf8");
  assert.ok(!plans.includes("telc-simulator.example"));
  assert.ok(!/aucun paiement en ligne/i.test(plans));
});
