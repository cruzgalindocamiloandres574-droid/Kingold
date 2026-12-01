import assert from "node:assert/strict";
import test from "node:test";
import { addOneMonthPreservingLocalTime, getInvoicePaidPeriodEnd } from "./billing-period.ts";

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

test("caps a retried invoice's paid window at the next scheduled installment", () => {
  assert.equal(
    getInvoicePaidPeriodEnd(
      "2026-01-10T11:00:00-05:00",
      "2026-02-01T11:00:00-05:00",
    ),
    "2026-02-01T16:00:00.000Z",
  );
});

test("keeps the normal monthly boundary when the next installment is later", () => {
  assert.equal(
    getInvoicePaidPeriodEnd(
      "2026-01-10T11:00:00-05:00",
      "2026-02-10T11:00:00-05:00",
    ),
    "2026-02-10T16:00:00.000Z",
  );
});

test("fails closed when the active subscription has no next installment date", () => {
  assert.equal(getInvoicePaidPeriodEnd("2026-01-10T11:00:00-05:00"), null);
});

test("fails closed when the published next installment predates a retried debit", () => {
  assert.equal(
    getInvoicePaidPeriodEnd(
      "2026-01-12T11:00:00-05:00",
      "2026-01-10T11:00:00-05:00",
    ),
    null,
  );
});

test("fails closed for an invalid published next-installment date", () => {
  assert.equal(
    getInvoicePaidPeriodEnd("2026-01-10T11:00:00-05:00", "not-a-date"),
    null,
  );
});
