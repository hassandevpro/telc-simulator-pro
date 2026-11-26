/** Logique pure du parcours de paiement : états affichés et opérateurs. */
import assert from "node:assert/strict";
import test from "node:test";
import { PENDING_EXPIRY_MINUTES } from "@/config/payments";
import { guessCameroonOperator, localCameroonDigits } from "@/lib/payments/cameroon-operator";
import { formatAmountFr, paymentViewState } from "@/lib/payments/payment-state";

const NOW = Date.parse("2026-11-26T12:00:00Z");
const aged = (minutes: number, status = "PENDING") => ({
  status,
  createdAt: new Date(NOW - minutes * 60_000),
});

test("un paiement PENDING récent est en attente, puis affiché expiré", () => {
  assert.equal(paymentViewState(aged(1), NOW), "waiting");
  assert.equal(paymentViewState(aged(PENDING_EXPIRY_MINUTES), NOW), "waiting");
  assert.equal(paymentViewState(aged(PENDING_EXPIRY_MINUTES + 1), NOW), "expired");
});

test("un statut terminal en base prime sur l'âge", () => {
  assert.equal(paymentViewState(aged(500, "SUCCESS"), NOW), "success");
  assert.equal(paymentViewState(aged(0, "FAILED"), NOW), "failed");
});

test("les formes courantes d'un numéro camerounais sont comprises", () => {
  for (const raw of ["699123456", "+237 699 12 34 56", "00237699123456", "699-123-456"]) {
    assert.equal(localCameroonDigits(raw), "699123456", raw);
  }
  for (const raw of ["", "69912345", "799123456", "+49 170 1234567"]) {
    assert.equal(localCameroonDigits(raw), null, raw);
  }
});

test("préfixes : indication d'opérateur, inconnu quand la tranche est incertaine", () => {
  for (const raw of ["699000000", "655000000", "659999999"]) {
    assert.equal(guessCameroonOperator(raw), "orange", raw);
  }
  for (const raw of ["670000000", "680000000", "650000000", "654999999"]) {
    assert.equal(guessCameroonOperator(raw), "mtn", raw);
  }
  for (const raw of ["620000000", "640000000", "abc"]) {
    assert.equal(guessCameroonOperator(raw), null, raw);
  }
});

test("montant en francs CFA lisible", () => {
  assert.equal(formatAmountFr(6500, "XAF").replace(/\s/g, " "), "6 500 FCFA");
});
