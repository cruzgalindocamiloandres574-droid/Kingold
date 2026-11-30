import assert from "node:assert/strict";
import test from "node:test";
import { addOneMonthPreservingLocalTime } from "./billing-period.ts";

test("preserves the seller-local day and time across a UTC date boundary", () => {
  assert.equal(
    addOneMonthPreservingLocalTime("2026-01-31T23:30:00-04:00"),
    "2026-03-01T03:30:00.000Z",
  );
});

test("clamps end-of-month dates in leap years", () => {
  assert.equal(
    addOneMonthPreservingLocalTime("2024-01-31T11:12:25.892-04:00"),
    "2024-02-29T15:12:25.892Z",
  );
});

test("preserves positive offsets and milliseconds", () => {
  assert.equal(
    addOneMonthPreservingLocalTime("2025-03-30T23:15:10.125+05:30"),
    "2025-04-30T17:45:10.125Z",
  );
});

test("returns null for impossible dates and offset-free values", () => {
  assert.equal(addOneMonthPreservingLocalTime("2025-02-30T10:00:00Z"), null);
  assert.equal(addOneMonthPreservingLocalTime("2025-02-28T10:00:00"), null);
});
