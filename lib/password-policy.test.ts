import assert from "node:assert/strict";
import test from "node:test";

import { getPasswordPolicyError, PASSWORD_MIN_LENGTH } from "./password-policy.ts";

test("requires a 12-character minimum", () => {
  assert.equal(PASSWORD_MIN_LENGTH, 12);
  assert.match(getPasswordPolicyError("Noir2026!Ab"), /12 caracteres/);
});

test("accepts a password with all required character classes", () => {
  assert.equal(getPasswordPolicyError("NoirVault2026!"), null);
});

test("requires lowercase, uppercase, digits, and an allowed symbol", () => {
  assert.match(getPasswordPolicyError("NOIRVAULT2026!"), /minúscula/);
  assert.match(getPasswordPolicyError("noirvault2026!"), /mayúscula/);
  assert.match(getPasswordPolicyError("NoirVaultOnly!"), /número/);
  assert.match(getPasswordPolicyError("NoirVault2026x"), /símbolo permitido/);
});

test("does not treat an unsupported emoji as a Supabase-supported symbol", () => {
  assert.match(getPasswordPolicyError("NoirVault2026😀"), /símbolo permitido/);
});
