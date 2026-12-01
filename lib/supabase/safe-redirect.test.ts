import assert from "node:assert/strict";
import test from "node:test";
import { getSafeNext } from "./safe-redirect.ts";

const origin = "https://noir-vault-psi.vercel.app";

test("preserves a same-origin path, query, and fragment", () => {
  assert.equal(getSafeNext("/cuenta?tab=library#saved", origin), "/cuenta?tab=library#saved");
});

test("falls back for missing, absolute, or protocol-relative destinations", () => {
  assert.equal(getSafeNext(null, origin), "/cuenta");
  assert.equal(getSafeNext("https://attacker.example/path", origin), "/cuenta");
  assert.equal(getSafeNext("//attacker.example/path", origin), "/cuenta");
});

test("rejects backslash-based URL authority ambiguity", () => {
  assert.equal(getSafeNext("/\\\\attacker.example/path", origin), "/cuenta");
});

test("checks the resolved URL origin after URL normalization", () => {
  assert.equal(getSafeNext("/%2e%2e//attacker.example/path", origin), "//attacker.example/path");
  assert.equal(getSafeNext("/%2f%2fattacker.example/path", origin), "/%2f%2fattacker.example/path");
});
