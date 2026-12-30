import assert from "node:assert/strict";
import test from "node:test";

import { shouldHideUnavailableTitleDetail, shouldReturnEmptyPublicAvailabilityPage } from "./catalog-availability-filter.ts";

test("visitors receive an empty page for source-pending records", () => {
  assert.equal(shouldReturnEmptyPublicAvailabilityPage(false, "pending"), true);
});

test("visitors receive an empty page when there are no upcoming eligible records", () => {
  assert.equal(shouldReturnEmptyPublicAvailabilityPage(false, "soon"), true);
});

test("administrators retain access to pending and upcoming inventory", () => {
  assert.equal(shouldReturnEmptyPublicAvailabilityPage(true, "pending"), false);
  assert.equal(shouldReturnEmptyPublicAvailabilityPage(true, "soon"), false);
});

test("ordinary catalogue filters are not short-circuited", () => {
  assert.equal(shouldReturnEmptyPublicAvailabilityPage(false, "internal"), false);
  assert.equal(shouldReturnEmptyPublicAvailabilityPage(false, "external"), false);
  assert.equal(shouldReturnEmptyPublicAvailabilityPage(false, null), false);
});

test("visitors cannot open upcoming, pending, or unclassified title details", () => {
  assert.equal(shouldHideUnavailableTitleDetail(false, "soon"), true);
  assert.equal(shouldHideUnavailableTitleDetail(false, "pending"), true);
  assert.equal(shouldHideUnavailableTitleDetail(false, null), true);
  assert.equal(shouldHideUnavailableTitleDetail(false, undefined), true);
});

test("available title details remain public and administrators retain review access", () => {
  assert.equal(shouldHideUnavailableTitleDetail(false, "available"), false);
  assert.equal(shouldHideUnavailableTitleDetail(true, "soon"), false);
  assert.equal(shouldHideUnavailableTitleDetail(true, "pending"), false);
  assert.equal(shouldHideUnavailableTitleDetail(true, null), false);
});
