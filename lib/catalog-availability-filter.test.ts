import assert from "node:assert/strict";
import test from "node:test";

import { shouldReturnEmptyPublicAvailabilityPage } from "./catalog-availability-filter.ts";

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
