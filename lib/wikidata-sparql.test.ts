import assert from "node:assert/strict";
import test from "node:test";
import { buildWikidataFilmsQuery } from "./wikidata-sparql.ts";

test("builds a small, Spanish-label film query with stable pagination", () => {
  const query = buildWikidataFilmsQuery(360, 20);

  assert.match(query, /SELECT \?film \?filmLabel/);
  assert.match(query, /\?film wdt:P31 wd:Q11424/);
  assert.match(query, /\?film rdfs:label \?filmLabel/);
  assert.match(query, /LANG\(\?filmLabel\) = "es"/);
  assert.match(query, /ORDER BY \?film/);
  assert.match(query, /LIMIT 20 OFFSET 360/);
  assert.doesNotMatch(query, /NOT EXISTS|SERVICE wikibase:label|SELECT DISTINCT/i);
});

test("rejects invalid offsets and batch sizes", () => {
  for (const offset of [-1, 1.5, Number.MAX_SAFE_INTEGER + 1, NaN]) {
    assert.throws(() => buildWikidataFilmsQuery(offset), RangeError);
  }
  for (const size of [0, -1, 1.5, 101, Number.MAX_SAFE_INTEGER + 1]) {
    assert.throws(() => buildWikidataFilmsQuery(0, size), RangeError);
  }
});
