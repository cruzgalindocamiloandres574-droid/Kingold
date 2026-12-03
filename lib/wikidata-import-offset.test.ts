import assert from "node:assert/strict";
import test from "node:test";
import {
  isValidWikidataRecoveryTarget,
  parseWikidataOffsetOverride,
  WIKIDATA_IMPORT_BATCH_SIZE,
} from "./wikidata-import-offset.ts";

test("allows no override for ordinary sync requests", () => {
  assert.deepEqual(parseWikidataOffsetOverride(null, false), { ok: true, offset: null });
});

test("requires an authorized admin POST for recovery offsets", () => {
  assert.deepEqual(parseWikidataOffsetOverride("20", false), {
    ok: false,
    reason: "admin-post-required",
  });
  assert.deepEqual(parseWikidataOffsetOverride("20", true), { ok: true, offset: 20 });
});

test("rejects malformed, fractional, exponent and unsafe offsets", () => {
  for (const value of ["", "-1", "1.5", "1e2", "01", "9007199254740992", " 20"]) {
    assert.deepEqual(parseWikidataOffsetOverride(value, true), {
      ok: false,
      reason: "invalid-offset",
    });
  }
});

test("recovery can skip only one bounded provider page", () => {
  assert.equal(isValidWikidataRecoveryTarget(20, 0), true);
  assert.equal(isValidWikidataRecoveryTarget(40, 20), true);
  assert.equal(isValidWikidataRecoveryTarget(19, 0), true);
  assert.equal(isValidWikidataRecoveryTarget(39, 20), true);
  assert.equal(isValidWikidataRecoveryTarget(21, 0), false);
  assert.equal(isValidWikidataRecoveryTarget(20, 20), false);
  assert.equal(isValidWikidataRecoveryTarget(-1, 0), false);
  assert.equal(isValidWikidataRecoveryTarget(1.5, 0), false);
  assert.equal(isValidWikidataRecoveryTarget(Number.MAX_SAFE_INTEGER + 1, 0), false);
  assert.equal(WIKIDATA_IMPORT_BATCH_SIZE, 20);
});
