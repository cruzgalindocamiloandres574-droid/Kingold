import assert from "node:assert/strict";
import test from "node:test";
import { hasPremiumEntitlement, shouldHidePremiumContent } from "./premium-entitlement.ts";

const NOW = Date.parse("2026-12-04T22:00:00.000Z");
const FUTURE = "2027-01-04T22:00:00.000Z";
const PAST = "2026-12-03T22:00:00.000Z";

test("grants access for active and trialing subscriptions before period end", () => {
  assert.equal(hasPremiumEntitlement([{ status: "active", current_period_end: FUTURE }], NOW), true);
  assert.equal(hasPremiumEntitlement([{ status: "trialing", current_period_end: FUTURE }], NOW), true);
});

test("denies expired, unpaid, past-due, paused, incomplete, and canceled subscriptions", () => {
  for (const status of ["active", "trialing", "past_due", "unpaid", "paused", "incomplete", "canceled", "incomplete_expired"]) {
    const expiry = status === "active" || status === "trialing" ? PAST : FUTURE;
    assert.equal(hasPremiumEntitlement([{ status, current_period_end: expiry }], NOW), false, status);
  }
});

test("fails closed for missing, malformed, or elapsed period end", () => {
  assert.equal(hasPremiumEntitlement([{ status: "active" }], NOW), false);
  assert.equal(hasPremiumEntitlement([{ status: "active", current_period_end: null }], NOW), false);
  assert.equal(hasPremiumEntitlement([{ status: "active", current_period_end: "not-a-date" }], NOW), false);
  assert.equal(hasPremiumEntitlement([{ status: "active", current_period_end: "2026-12-04T22:00:00.000Z" }], NOW), false);
  assert.equal(hasPremiumEntitlement(null, NOW), false);
  assert.equal(hasPremiumEntitlement("active", NOW), false);
});

test("accepts any current entitlement in a mixed subscription history", () => {
  assert.equal(hasPremiumEntitlement([
    { status: "canceled", current_period_end: FUTURE },
    { status: "active", current_period_end: PAST },
    { status: "trialing", current_period_end: FUTURE },
  ], NOW), true);
});

test("hides Premium content without entitlement and preserves non-Premium content", () => {
  assert.equal(shouldHidePremiumContent(true, false), true);
  assert.equal(shouldHidePremiumContent(true, true), false);
  assert.equal(shouldHidePremiumContent(false, false), false);
  assert.equal(shouldHidePremiumContent(null, false), false);
});
