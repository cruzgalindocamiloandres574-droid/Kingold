import assert from "node:assert/strict";
import test from "node:test";
import { parseWikidataBindings } from "./wikidata-import-response.ts";

test("parses a valid SPARQL bindings page", () => {
  const page = parseWikidataBindings({
    results: {
      bindings: [{
        film: { type: "uri", value: "http://www.wikidata.org/entity/Q42" },
        filmLabel: { type: "literal", value: "Example Film", "xml:lang": "es" },
        filmDescription: { type: "literal", value: "Descripción" },
      }],
    },
  });

  assert.equal(page.fetchedCount, 1);
  assert.equal(page.skippedInvalidCount, 0);
  assert.equal(page.bindings[0].filmLabel.value, "Example Film");
});

test("accepts a real empty final page", () => {
  assert.deepEqual(
    parseWikidataBindings({ results: { bindings: [] } }),
    { bindings: [], fetchedCount: 0, skippedInvalidCount: 0 },
  );
});

test("rejects error JSON and malformed SPARQL envelopes", () => {
  for (const payload of [
    null,
    [],
    { error: "upstream unavailable" },
    { results: null },
    { results: {} },
    { results: { bindings: null } },
  ]) {
    assert.throws(
      () => parseWikidataBindings(payload),
      /results\.bindings válido/,
    );
  }
});

test("skips malformed individual rows but preserves the raw provider page length", () => {
  const page = parseWikidataBindings({
    results: {
      bindings: [
        {
          film: { value: "https://www.wikidata.org/entity/Q100" },
          filmLabel: { value: "Valid" },
        },
        null,
        { film: { value: "https://evil.example/entity/Q200" }, filmLabel: { value: "Bad host" } },
        { film: { value: "https://www.wikidata.org/entity/Q300" }, filmLabel: { value: "" } },
      ],
    },
  });

  assert.equal(page.bindings.length, 1);
  assert.equal(page.fetchedCount, 4);
  assert.equal(page.skippedInvalidCount, 3);
});
