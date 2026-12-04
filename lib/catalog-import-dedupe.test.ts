import assert from "node:assert/strict";
import test from "node:test";
import {
  filterNewLibriVoxRows,
  filterWikidataRowsWithoutTitleConflicts,
} from "./catalog-import-dedupe.ts";

test("LibriVox skips provider URLs that were already imported", () => {
  const rows = [
    { title: "Book A", catalog_source: "https://librivox.org/book-a" },
    { title: "Book B", catalog_source: "https://librivox.org/book-b" },
  ];

  assert.deepEqual(
    filterNewLibriVoxRows(rows, ["https://librivox.org/book-a"], []),
    [rows[1]],
  );
});

test("LibriVox deduplication compares URLs containing commas and parentheses literally", () => {
  const source = "https://librivox.org/essays,letters-(collection)/";

  assert.deepEqual(
    filterNewLibriVoxRows(
      [{ title: "Special characters", catalog_source: source }],
      [source],
      [],
    ),
    [],
  );
});

test("LibriVox skips titles already used by another catalogue source", () => {
  const rows = [
    { title: "The Odyssey", catalog_source: "https://librivox.org/odyssey" },
    { title: "New Book", catalog_source: "https://librivox.org/new-book" },
  ];

  assert.deepEqual(filterNewLibriVoxRows(rows, [], ["The Odyssey"]), [rows[1]]);
});

test("LibriVox deduplicates repeated titles and provider URLs inside one batch", () => {
  const rows = [
    { title: "Same Title", catalog_source: "https://librivox.org/one" },
    { title: "Same Title", catalog_source: "https://librivox.org/two" },
    { title: "Other Title", catalog_source: "https://librivox.org/one" },
  ];

  assert.deepEqual(filterNewLibriVoxRows(rows, [], []), [rows[0]]);
});

test("LibriVox reserves a provider URL even when its first title collides", () => {
  const rows = [
    { title: "Already in catalogue", catalog_source: "https://librivox.org/same-id" },
    { title: "Second title for same provider ID", catalog_source: "https://librivox.org/same-id" },
  ];

  assert.deepEqual(filterNewLibriVoxRows(rows, [], ["Already in catalogue"]), []);
});

test("Wikidata allows an existing title to be refreshed by the same QID", () => {
  const rows = [
    { title: "Example Film", wikidata_id: "Q123" },
    { title: "Another Film", wikidata_id: "Q456" },
  ];

  assert.deepEqual(
    filterWikidataRowsWithoutTitleConflicts(rows, [
      { title: "Example Film", wikidata_id: "Q123" },
    ]),
    rows,
  );
});

test("Wikidata skips titles owned by other providers or QIDs", () => {
  const rows = [
    { title: "The Odyssey", wikidata_id: "Q111" },
    { title: "Existing Wikidata Title", wikidata_id: "Q222" },
    { title: "New Film", wikidata_id: "Q333" },
  ];

  assert.deepEqual(
    filterWikidataRowsWithoutTitleConflicts(rows, [
      { title: "The Odyssey", wikidata_id: null },
      { title: "Existing Wikidata Title", wikidata_id: "Q999" },
    ]),
    [rows[2]],
  );
});

test("Wikidata keeps only one candidate when a provider batch repeats a title", () => {
  const rows = [
    { title: "Repeated", wikidata_id: "Q1" },
    { title: "Repeated", wikidata_id: "Q2" },
  ];

  assert.deepEqual(filterWikidataRowsWithoutTitleConflicts(rows, []), [rows[0]]);
});

test("Wikidata keeps only one candidate when a provider batch repeats a QID with different titles", () => {
  const rows = [
    { title: "First label", wikidata_id: "Q900" },
    { title: "Second label", wikidata_id: "Q900" },
  ];

  assert.deepEqual(filterWikidataRowsWithoutTitleConflicts(rows, []), [rows[0]]);
});

test("Both filters reject blank identity fields rather than inserting unusable rows", () => {
  assert.deepEqual(
    filterNewLibriVoxRows([
      { title: "Valid", catalog_source: "" },
      { title: "   ", catalog_source: "https://librivox.org/blank-title" },
    ], [], []),
    [],
  );
  assert.deepEqual(
    filterWikidataRowsWithoutTitleConflicts([
      { title: " ", wikidata_id: "Q1" },
      { title: "No QID", wikidata_id: " " },
    ], []),
    [],
  );
});
