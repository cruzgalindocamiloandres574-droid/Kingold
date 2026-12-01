import assert from "node:assert/strict";
import test from "node:test";
import { addOneMonthPreservingLocalTime, getInvoicePaidPeriodEnd, getNextUnpaidInstallmentDate } from "./billing-period.ts";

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

test("uses the next scheduled installment even when a retry would shift the monthly anniversary", () => {
  assert.equal(
    getInvoicePaidPeriodEnd(
      "2026-01-12T11:00:00-05:00",
      "2026-03-01T11:00:00-05:00",
    ),
    "2026-03-01T16:00:00.000Z",
  );
});

test("preserves the scheduled monthly boundary when it follows the paid debit", () => {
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


test("uses the next scheduled unpaid invoice, not the retry debit plus one month", () => {
  const currentPaidRetry = {
    id: 101,
    preapproval_id: "preapproval-1",
    debit_date: "2026-01-12T11:00:00-05:00",
  };
  const invoices = [
    { id: 99, preapproval_id: "preapproval-1", type: "scheduled", status: "scheduled", summarized: "pending", debit_date: "2026-01-01T11:00:00-05:00" },
    currentPaidRetry,
    { id: 102, preapproval_id: "preapproval-1", type: "scheduled", status: "scheduled", summarized: "pending", debit_date: "2026-02-01T11:00:00-05:00" },
    { id: 103, preapproval_id: "other-preapproval", type: "scheduled", status: "scheduled", summarized: "pending", debit_date: "2026-01-20T11:00:00-05:00" },
  ];

  const nextDate = getNextUnpaidInstallmentDate(currentPaidRetry, invoices);
  assert.equal(nextDate, "2026-02-01T11:00:00-05:00");
  assert.equal(
    getInvoicePaidPeriodEnd(currentPaidRetry.debit_date, nextDate),
    "2026-02-01T16:00:00.000Z",
  );
});

test("requires an unambiguous pending invoice for the same preapproval", () => {
  const current = { id: "paid", preapproval_id: "preapproval-1", debit_date: "2026-01-12T11:00:00-05:00" };
  assert.equal(getNextUnpaidInstallmentDate(current, [
    { id: "next", preapproval_id: "preapproval-1", type: "scheduled", status: "scheduled", summarized: "approved", debit_date: "2026-02-01T11:00:00-05:00" },
  ]), null);
  assert.equal(getNextUnpaidInstallmentDate(current, [
    { id: "next", preapproval_id: "preapproval-1", type: "scheduled", status: "scheduled", summarized: "pending", debit_date: "invalid" },
  ]), null);
  assert.equal(getNextUnpaidInstallmentDate(current, []), null);
});

test("selects the earliest future pending installment after a retry", () => {
  const current = { id: "paid", preapproval_id: "preapproval-1", debit_date: "2026-01-12T11:00:00-05:00" };
  assert.equal(getNextUnpaidInstallmentDate(current, [
    { id: "later", preapproval_id: "preapproval-1", type: "scheduled", status: "scheduled", summarized: "pending", debit_date: "2026-03-01T11:00:00-05:00" },
    { id: "earlier", preapproval_id: "preapproval-1", type: "scheduled", status: "scheduled", summarized: "pending", debit_date: "2026-02-01T11:00:00-05:00" },
  ]), "2026-02-01T11:00:00-05:00");
});
