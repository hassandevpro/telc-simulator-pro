/**
 * Pages légales : chaque lien du pied de page existe, les textes reprennent la
 * configuration réellement facturée, et rien n'est inventé pour l'éditeur.
 */
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import test, { mock } from "node:test";
import type { ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { GUARANTEE, PACK_TIERS, formatXaf } from "@/config/packs";
import { LEGAL_FIELDS, LEGAL_INFO, LEGAL_PAGES, missingLegalFields } from "@/config/legal";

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

test("les CGV annoncent les prix et durées réellement configurés", async () => {
  const terms = await html("/cgv");
  for (const pack of PACK_TIERS) {
    assert.ok(terms.includes(formatXaf(pack.priceXaf)), pack.tier);
    assert.ok(terms.includes(`${pack.durationDays} jours`), pack.tier);
  }
  assert.match(terms, /non affilié à telc gGmbH/);
});

test("remboursement : garantie de la configuration, jamais automatique", async () => {
  const refund = await html("/remboursement");
  assert.ok(refund.includes(GUARANTEE.fr));
  assert.match(refund, /n’est pas automatique/);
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

