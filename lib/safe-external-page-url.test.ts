import assert from "node:assert/strict";
import test from "node:test";
import { getCatalogSourcePageUrl, getSafeExternalPageUrl } from "./safe-external-page-url.ts";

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


test("rejects local, intranet and IP-literal navigation destinations", () => {
  for (const value of [
    "https://localhost/admin",
    "https://portal.localhost/login",
    "https://nas.local/file",
    "https://service.internal/metadata",
    "https://127.0.0.1/admin",
    "https://192.168.1.10/file",
    "https://[::1]/admin",
    "https://2130706433/admin",
    "https://intranet/help",
    "https://example.org:443/page",
  ]) {
    assert.equal(getSafeExternalPageUrl(value), undefined, value);
  }
});


test("prefers the canonical source page stored in catalogue metadata", () => {
  assert.equal(
    getCatalogSourcePageUrl(
      "https://commons.wikimedia.org/wiki/File:Cuando_las_recompensas_fallan.webm",
      "wikimedia_commons",
    ),
    "https://commons.wikimedia.org/wiki/File:Cuando_las_recompensas_fallan.webm",
  );
});

test("falls back to a safe URL-shaped catalogue source when metadata has no URL", () => {
  assert.equal(
    getCatalogSourcePageUrl(
      null,
      "https://www.promofest.org/films/pasion-oriental",
    ),
    "https://www.promofest.org/films/pasion-oriental",
  );
});

test("falls back when the metadata source page is unsafe", () => {
  assert.equal(
    getCatalogSourcePageUrl(
      "javascript:alert(1)",
      "https://commons.wikimedia.org/wiki/File:Example.webm",
    ),
    "https://commons.wikimedia.org/wiki/File:Example.webm",
  );
});

test("does not return an unsafe metadata or catalogue source", () => {
  assert.equal(
    getCatalogSourcePageUrl("javascript:alert(1)", "wikimedia_commons"),
    undefined,
  );
});
