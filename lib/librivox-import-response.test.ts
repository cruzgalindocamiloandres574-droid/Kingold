import assert from "node:assert/strict";
import test from "node:test";
import {
  formatLibriVoxHttpError,
  LIBRIVOX_IMPORT_BATCH_SIZE,
  parseLibriVoxBooks,
} from "./librivox-import-response.ts";

test("uses a conservative batch size below the provider maximum", () => {
  assert.equal(LIBRIVOX_IMPORT_BATCH_SIZE, 100);
  assert.ok(LIBRIVOX_IMPORT_BATCH_SIZE > 0);
  assert.ok(LIBRIVOX_IMPORT_BATCH_SIZE <= 500);
});

test("parses a valid list of LibriVox books", () => {
  const books = parseLibriVoxBooks(JSON.stringify({
    books: [{ id: "42", title: "Example", url_librivox: "https://librivox.org/example" }],
  }));

  assert.equal(books.length, 1);
  assert.equal(books[0].id, "42");
});

test("accepts a valid empty final page", () => {
  assert.deepEqual(parseLibriVoxBooks('{"books":[]}'), []);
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

test("rejects malformed entries inside the books array", () => {
  assert.throws(() => parseLibriVoxBooks('{"books":[null]}'), /registro de audiolibro no válido/);
  assert.throws(() => parseLibriVoxBooks('{"books":[[]]}'), /registro de audiolibro no válido/);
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
