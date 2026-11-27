/** Un changement de mot de passe ferme les sessions déjà ouvertes. */
import assert from "node:assert/strict";
import test from "node:test";
import {
  ROLE_REFRESH_MS,
  passwordFingerprint,
  refreshRoleToken,
  type RoleToken,
} from "@/lib/auth-policy";

const user = (passwordHash: string | null) => async () => ({
  role: "STUDENT",
  plan: "FREE",
  passwordHash,
});
const token = (extra: RoleToken = {}): RoleToken => ({ sub: "u1", checkedAt: 0, ...extra });
const later = ROLE_REFRESH_MS + 1;

test("même mot de passe : la session continue", async () => {
  const pv = passwordFingerprint("hash-1");
  const result = await refreshRoleToken(token({ pv }), user("hash-1"), later);
  assert.equal(result?.pv, pv);
});

test("mot de passe changé : la session est invalidée", async () => {
  const pv = passwordFingerprint("hash-1");
  assert.equal(await refreshRoleToken(token({ pv }), user("hash-2"), later), null);
});

test("compte Google qui se donne un mot de passe : l'ancienne session tombe", async () => {
  const pv = passwordFingerprint(null);
  assert.equal(await refreshRoleToken(token({ pv }), user("hash-1"), later), null);
});

test("jeton antérieur sans empreinte : accepté, puis suivi", async () => {
  const first = await refreshRoleToken(token(), user("hash-1"), later);
  assert.equal(first?.pv, passwordFingerprint("hash-1"));
  assert.equal(await refreshRoleToken(first!, user("hash-2"), later + ROLE_REFRESH_MS + 1), null);
});

test("l'empreinte ne contient pas le hachage du mot de passe", () => {
  const hash = "$2b$10$abcdefghijklmnopqrstuv";
  assert.ok(!passwordFingerprint(hash).includes(hash.slice(7, 20)));
  assert.equal(passwordFingerprint(hash).length, 16);
});
