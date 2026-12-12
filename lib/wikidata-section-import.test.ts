import assert from "node:assert/strict";
import test from "node:test";
import { buildWikidataSectionQuery } from "./wikidata-section-import.ts";

test("builds bounded Spanish-label anime and manga queries", () => {
  const anime = buildWikidataSectionQuery("anime", 40, 20);
  const manga = buildWikidataSectionQuery("manga", 60, 10);
  const series = buildWikidataSectionQuery("series", 0, 20);
  const podcast = buildWikidataSectionQuery("podcast", 0, 20);

  assert.match(anime, /wd:Q1107/);
  assert.match(anime, /wd:Q63952888/);
  assert.match(anime, /wd:Q20650540/);
  assert.match(manga, /wd:Q8274/);
  assert.match(manga, /wd:Q21198342/);
  assert.match(series, /wd:Q5398426/);
  assert.match(series, /wd:Q581714/);
  assert.match(podcast, /wd:Q24634210/);
  for (const query of [anime, manga, series, podcast]) {
    assert.match(query, /SELECT DISTINCT/);
    assert.match(query, /LANG\(\?filmLabel\) = "es"/);
    assert.match(query, /schema:description/);
    assert.match(query, /ORDER BY \?film/);
  }
  assert.match(anime, /LIMIT 20 OFFSET 40/);
  assert.match(manga, /LIMIT 10 OFFSET 60/);
});

test("rejects unsupported sections, offsets, and batch sizes", () => {
  assert.throws(() => buildWikidataSectionQuery("concert" as never, 0), RangeError);
  for (const offset of [-1, 1.5, Number.MAX_SAFE_INTEGER + 1, NaN]) {
    assert.throws(() => buildWikidataSectionQuery("anime", offset), RangeError);
  }
  for (const size of [0, -1, 1.5, 51, Number.MAX_SAFE_INTEGER + 1]) {
    assert.throws(() => buildWikidataSectionQuery("manga", 0, size), RangeError);
  }
});
