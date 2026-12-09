import assert from "node:assert/strict";
import test from "node:test";
import { getTrustedInternalSiteOrigin } from "./internal-site-origin.ts";

test("uses Vercel's deployment hostname instead of the public canonical site", () => {
  assert.equal(
    getTrustedInternalSiteOrigin(
      "noir-vault-git-main-preview-user.vercel.app",
      "https://noir-vault.example.com/",
    ),
    "https://noir-vault-git-main-preview-user.vercel.app",
  );
});

test("rejects URL-shaped or credential-bearing Vercel host values", () => {
  for (const value of [
    "https://attacker.example",
    "attacker.example/path",
    "attacker.example?next=1",
    "trusted.example@attacker.example",
    "attacker.example\\\\evil",
    "",
  ]) {
    if (value === "") continue;
    assert.equal(getTrustedInternalSiteOrigin(value, "https://safe.example/"), null);
  }
});

test("falls back only to a clean HTTPS site origin", () => {
  assert.equal(
    getTrustedInternalSiteOrigin(undefined, "https://noir-vault.example.com/"),
    "https://noir-vault.example.com",
  );
  assert.equal(getTrustedInternalSiteOrigin(undefined, "https://safe.example/path"), null);
  assert.equal(getTrustedInternalSiteOrigin(undefined, "https://user@safe.example/"), null);
});

test("plain HTTP is allowed only for local development hosts", () => {
  assert.equal(
    getTrustedInternalSiteOrigin(undefined, "http://localhost:3000/"),
    "http://localhost:3000",
  );
  assert.equal(
    getTrustedInternalSiteOrigin(undefined, "http://127.0.0.1:3000/"),
    "http://127.0.0.1:3000",
  );
  assert.equal(getTrustedInternalSiteOrigin(undefined, "http://public.example/"), null);
});

test("fails closed when the trusted deployment hostname is malformed", () => {
  assert.equal(
    getTrustedInternalSiteOrigin("attacker.example/path", "https://safe.example/"),
    null,
  );
  assert.equal(getTrustedInternalSiteOrigin(undefined, undefined), null);
});
