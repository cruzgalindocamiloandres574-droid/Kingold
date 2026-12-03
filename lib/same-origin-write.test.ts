import assert from "node:assert/strict";
import test from "node:test";
import { isSameOriginWrite } from "./same-origin-write.ts";

test("accepts the exact request origin", () => {
  assert.equal(isSameOriginWrite("https://noir.example", "https://noir.example/api/checkout"), true);
  assert.equal(isSameOriginWrite("http://localhost:3000", "http://localhost:3000/api/checkout"), true);
});

test("rejects a foreign, missing, null, or malformed origin", () => {
  for (const origin of [null, "null", "", "not-a-url", "https://evil.example", "https://noir.example.evil"]) {
    assert.equal(isSameOriginWrite(origin, "https://noir.example/api/checkout"), false, String(origin));
  }
});

test("rejects Origin values that include paths or query strings", () => {
  assert.equal(isSameOriginWrite("https://noir.example/path", "https://noir.example/api/checkout"), false);
  assert.equal(isSameOriginWrite("https://noir.example?next=/", "https://noir.example/api/checkout"), false);
});

test("does not allow an origin containing user credentials to match", () => {
  assert.equal(isSameOriginWrite("https://user:pass@noir.example", "https://noir.example/api/checkout"), false);
});

test("the scheme and port are part of the origin", () => {
  assert.equal(isSameOriginWrite("http://noir.example", "https://noir.example/api/checkout"), false);
  assert.equal(isSameOriginWrite("https://noir.example:444", "https://noir.example/api/checkout"), false);
});
