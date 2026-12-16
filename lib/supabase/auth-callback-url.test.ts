import assert from "node:assert/strict";
import test from "node:test";
import { buildAuthCallbackUrl } from "./auth-callback-url.ts";

test("production callback uses the exact origin currently visited", () => {
  assert.equal(
    buildAuthCallbackUrl("https://noirvault.example.com", "/cuenta"),
    "https://noirvault.example.com/auth/confirm?next=%2Fcuenta",
  );
});

test("preview callback stays on the current Vercel preview origin", () => {
  assert.equal(
    buildAuthCallbackUrl(
      "https://noir-vault-git-main-cruzgalindocamiloandres574-8998.vercel.app",
      "/cuenta",
    ),
    "https://noir-vault-git-main-cruzgalindocamiloandres574-8998.vercel.app/auth/confirm?next=%2Fcuenta",
  );
});

test("uses the stable branch-scoped site URL instead of a one-off preview deployment URL", () => {
  assert.equal(
    buildAuthCallbackUrl(
      "https://noir-vault-carmqcjhx-cruzgalindocamiloandres574-8998.vercel.app",
      "/cuenta",
      "https://noir-vault-git-staging-n-f9f78f-cruzgalindocamiloandres574-8998.vercel.app",
    ),
    "https://noir-vault-git-staging-n-f9f78f-cruzgalindocamiloandres574-8998.vercel.app/auth/confirm?next=%2Fcuenta",
  );
});

test("falls back to the current origin when no canonical site URL is configured", () => {
  assert.equal(
    buildAuthCallbackUrl("https://preview.example.com", "/cuenta"),
    "https://preview.example.com/auth/confirm?next=%2Fcuenta",
  );
});

test("rejects insecure or credential-bearing configured site URLs", () => {
  assert.throws(() => buildAuthCallbackUrl("https://preview.example.com", "/cuenta", "http://preview.example.com"));
  assert.throws(() => buildAuthCallbackUrl("https://preview.example.com", "/cuenta", "https://user:pass@example.com"));
});

test("local development callback supports localhost", () => {
  assert.equal(
    buildAuthCallbackUrl("http://localhost:3000", "/restablecer"),
    "http://localhost:3000/auth/confirm?next=%2Frestablecer",
  );
});

test("rejects insecure remote and credential-bearing callback origins", () => {
  assert.throws(() => buildAuthCallbackUrl("http://preview.example.com", "/cuenta"));
  assert.throws(() => buildAuthCallbackUrl("https://user:pass@example.com", "/cuenta"));
});

test("rejects external or protocol-relative next paths", () => {
  assert.throws(() => buildAuthCallbackUrl("https://noirvault.example.com", "https://evil.example"));
  assert.throws(() => buildAuthCallbackUrl("https://noirvault.example.com", "//evil.example"));
});
