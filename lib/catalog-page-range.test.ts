import assert from "node:assert/strict";
import test from "node:test";

import { isCatalogRangeExhaustedError } from "./catalog-page-range.ts";

test("recognizes an offset beyond the filtered catalogue rows", () => {
  assert.equal(isCatalogRangeExhaustedError({
    code: "PGRST103",
    details: "An offset of 40 was requested, but there are only 38 rows.",
  }), true);
});

test("recognizes an offset equal to the row count as an empty next page", () => {
  assert.equal(isCatalogRangeExhaustedError({
    code: "PGRST103",
    details: "An offset of 20 was requested, but there are only 20 rows.",
  }), true);
});

test("does not treat a valid in-range offset as exhausted", () => {
  assert.equal(isCatalogRangeExhaustedError({
    code: "PGRST103",
    details: "An offset of 20 was requested, but there are only 28 rows.",
  }), false);
});

test("does not hide other PostgREST or database errors", () => {
  assert.equal(isCatalogRangeExhaustedError({
    code: "57014",
    details: "canceling statement due to statement timeout",
  }), false);
  assert.equal(isCatalogRangeExhaustedError({
    code: "PGRST103",
    details: "Requested range not satisfiable",
  }), false);
});

test("rejects malformed and non-object errors", () => {
  assert.equal(isCatalogRangeExhaustedError(null), false);
  assert.equal(isCatalogRangeExhaustedError("PGRST103"), false);
  assert.equal(isCatalogRangeExhaustedError({
    code: "PGRST103",
    details: "An offset of many was requested, but there are only 38 rows.",
  }), false);
});
