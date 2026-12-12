import assert from "node:assert/strict";
import test from "node:test";
import {
  assertLibriVoxPageHasImportableEntries,
  formatLibriVoxHttpError,
  isCurrentLibriVoxCheckpoint,
  isValidLibriVoxRecoveryTarget,
  LIBRIVOX_IMPORT_BATCH_SIZE,
  LIBRIVOX_PENDING_CATALOG_STATUS,
  LIBRIVOX_PENDING_CATALOG_AVAILABILITY,
  parseLibriVoxBooks,
  parseLibriVoxOffsetOverride,
  parseLibriVoxRetryAfter,
} from "./librivox-import-response.ts";

test("uses a conservative batch size below the provider maximum", () => {
  assert.equal(LIBRIVOX_IMPORT_BATCH_SIZE, 100);
  assert.ok(LIBRIVOX_IMPORT_BATCH_SIZE > 0);
  assert.ok(LIBRIVOX_IMPORT_BATCH_SIZE <= 500);
});

test("parses a valid list of LibriVox books and preserves provider page length", () => {
  const page = parseLibriVoxBooks(JSON.stringify({
    books: [{ id: "42", title: "Example", url_librivox: "https://librivox.org/example" }],
  }));

  assert.equal(page.books.length, 1);
  assert.equal(page.books[0].id, "42");
  assert.equal(page.fetchedCount, 1);
  assert.equal(page.skippedInvalidCount, 0);
});

test("accepts a valid empty final page", () => {
  assert.deepEqual(parseLibriVoxBooks('{"books":[]}'), {
    books: [],
    fetchedCount: 0,
    skippedInvalidCount: 0,
  });
});

test("rejects invalid JSON rather than completing the import", () => {
  assert.throws(
    () => parseLibriVoxBooks("<html>Bad Request</html>"),
    /JSON no válida/,
  );
});

test("rejects a missing or non-array books field", () => {
  assert.throws(() => parseLibriVoxBooks('{"error":"Bad Request"}'), /lista válida/);
  assert.throws(() => parseLibriVoxBooks('{"books":null}'), /lista válida/);
});

test("skips malformed entries but preserves valid books and the raw offset count", () => {
  const page = parseLibriVoxBooks(JSON.stringify({
    books: [
      { id: "42", title: "Valid entry" },
      null,
      "unexpected string",
      17,
      [],
      { id: "43", title: "Another valid entry" },
    ],
  }));

  assert.deepEqual(page.books.map((book) => book.id), ["42", "43"]);
  assert.equal(page.fetchedCount, 6);
  assert.equal(page.skippedInvalidCount, 4);
});

test("does not advance a full page containing only malformed entries", () => {
  const page = parseLibriVoxBooks(JSON.stringify({
    books: Array.from({ length: LIBRIVOX_IMPORT_BATCH_SIZE }, (_, index) => index),
  }));

  assert.equal(page.books.length, 0);
  assert.equal(page.fetchedCount, LIBRIVOX_IMPORT_BATCH_SIZE);
  assert.equal(page.skippedInvalidCount, LIBRIVOX_IMPORT_BATCH_SIZE);
  assert.throws(
    () => assertLibriVoxPageHasImportableEntries(page.fetchedCount, page.books.length),
    /se conserva el cursor para reintentar/,
  );
});

test("does not mark a short malformed-only page complete", () => {
  const page = parseLibriVoxBooks(JSON.stringify({ books: [null, "bad"] }));

  assert.equal(page.fetchedCount, 2);
  assert.throws(
    () => assertLibriVoxPageHasImportableEntries(page.fetchedCount, page.books.length),
    /se conserva el cursor para reintentar/,
  );
});

test("allows an empty final page and a page with at least one importable row", () => {
  assert.doesNotThrow(() => assertLibriVoxPageHasImportableEntries(0, 0));
  assert.doesNotThrow(() => assertLibriVoxPageHasImportableEntries(6, 1));
});

test("allows an admin POST to request a safe non-negative LibriVox offset", () => {
  assert.deepEqual(parseLibriVoxOffsetOverride("0", true), { ok: true, offset: 0 });
  assert.deepEqual(parseLibriVoxOffsetOverride("100", true), { ok: true, offset: 100 });
});

test("does not allow Cron or non-admin requests to override the LibriVox offset", () => {
  assert.deepEqual(parseLibriVoxOffsetOverride("100", false), {
    ok: false,
    reason: "admin-post-required",
  });
  assert.deepEqual(parseLibriVoxOffsetOverride(null, false), { ok: true, offset: null });
});

test("rejects malformed, negative, decimal, scientific and unsafe LibriVox offsets", () => {
  for (const raw of ["", "-1", "1.5", "1e3", "01", "9007199254740992"]) {
    assert.deepEqual(parseLibriVoxOffsetOverride(raw, true), {
      ok: false,
      reason: "invalid-offset",
    });
  }
});

test("parses numeric and HTTP-date Retry-After headers safely", () => {
  const now = Date.parse("Sat, 12 Dec 2026 18:00:00 GMT");
  assert.equal(parseLibriVoxRetryAfter("7", now), 7);
  assert.equal(parseLibriVoxRetryAfter("0", now), 0);
  assert.equal(parseLibriVoxRetryAfter("Sat, 12 Dec 2026 18:00:09 GMT", now), 9);
  assert.equal(parseLibriVoxRetryAfter(null, now), 5);
  assert.equal(parseLibriVoxRetryAfter("invalid", now), 5);
  assert.equal(parseLibriVoxRetryAfter("7200", now), 3600);
});

test("formats provider errors without control characters and caps diagnostic detail", () => {
  assert.equal(
    formatLibriVoxHttpError(400, "Bad\nRequest\tfrom provider"),
    "LibriVox API status 400 · Bad Request from provider",
  );

  const longBody = "x".repeat(500);
  const result = formatLibriVoxHttpError(400, longBody);
  assert.equal(result.length, "LibriVox API status 400 · ".length + 240);
});


test("a LibriVox recovery is valid only while the original checkpoint is still pending", () => {
  assert.equal(isCurrentLibriVoxCheckpoint(100, false, 100), true);
  assert.equal(isCurrentLibriVoxCheckpoint(200, false, 100), false);
  assert.equal(isCurrentLibriVoxCheckpoint(100, true, 100), false);
  assert.equal(isCurrentLibriVoxCheckpoint(-1, false, -1), false);
});

test("a LibriVox recovery target can skip only one non-empty provider page", () => {
  assert.equal(isValidLibriVoxRecoveryTarget(100, 0), true);
  assert.equal(isValidLibriVoxRecoveryTarget(175, 100), true);
  assert.equal(isValidLibriVoxRecoveryTarget(100, 100), false);
  assert.equal(isValidLibriVoxRecoveryTarget(250, 100), false);
  assert.equal(isValidLibriVoxRecoveryTarget(-1, 0), false);
});


test("keeps LibriVox imports pending until local rights review is complete", () => {
  assert.equal(LIBRIVOX_PENDING_CATALOG_STATUS, "soon");
  assert.equal(LIBRIVOX_PENDING_CATALOG_AVAILABILITY, "source_pending");
});
