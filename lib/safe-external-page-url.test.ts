import assert from "node:assert/strict";
import test from "node:test";
import { getSafeExternalPageUrl } from "./safe-external-page-url.ts";

test("accepts HTTPS navigation links and preserves useful query and fragment data", () => {
  assert.equal(
    getSafeExternalPageUrl("https://commons.wikimedia.org/wiki/File:Example.webm?action=history#file"),
    "https://commons.wikimedia.org/wiki/File:Example.webm?action=history#file",
  );
  assert.equal(getSafeExternalPageUrl(" https://www.nasa.gov/podcasts/ "), "https://www.nasa.gov/podcasts/");
});

test("rejects non-HTTPS and scheme-relative destinations", () => {
  for (const value of [
    "http://example.com/title",
    "javascript:alert(1)",
    "data:text/html,hello",
    "//example.com/title",
    "ftp://example.com/title",
  ]) {
    assert.equal(getSafeExternalPageUrl(value), undefined);
  }
});

test("rejects credentials, explicit ports, control characters and oversized values", () => {
  for (const value of [
    "https://user@example.com/title",
    "https://user:pass@example.com/title",
    "https://example.com:8443/title",
    "https://example.com/\nnext",
    "https://example.com/" + "x".repeat(2048),
  ]) {
    assert.equal(getSafeExternalPageUrl(value), undefined);
  }
});

test("rejects non-string and malformed values", () => {
  assert.equal(getSafeExternalPageUrl(null), undefined);
  assert.equal(getSafeExternalPageUrl({ url: "https://example.com" }), undefined);
  assert.equal(getSafeExternalPageUrl("not a URL"), undefined);
  assert.equal(getSafeExternalPageUrl(""), undefined);
});
