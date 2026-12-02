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

test("rejects destinations that normalize into protocol-relative paths", () => {
  assert.equal(getSafeNext("/%2e%2e//attacker.example/path", origin), "/cuenta");
  assert.equal(getSafeNext("/%2f%2fattacker.example/path", origin), "/%2f%2fattacker.example/path");
});

test("rejects tab-normalized external authorities while preserving valid paths", () => {
  assert.equal(getSafeNext("/" + String.fromCharCode(9) + "//attacker.example/path", origin), "/cuenta");
  assert.equal(getSafeNext("/planes", origin), "/planes");
});
