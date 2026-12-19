import assert from "node:assert/strict";
import test from "node:test";
import { classifyNetworkFailure, isTransientMediaStatus } from "./media-audit-classification.mjs";

test("marks temporary HTTP states as inconclusive rather than broken", () => {
  for (const status of [408, 425, 500, 502, 503, 504, 599]) {
    assert.equal(isTransientMediaStatus(status), true, String(status));
  }
});

test("keeps definitive client and success statuses outside the transient group", () => {
  for (const status of [200, 206, 301, 403, 404, 410]) {
    assert.equal(isTransientMediaStatus(status), false, String(status));
  }
});

test("classifies timeouts as inconclusive", () => {
  const result = classifyNetworkFailure(Object.assign(new Error("aborted"), { name: "AbortError" }));
  assert.equal(result.inconclusive, true);
  assert.equal(result.inconclusiveReason, "timeout");
});

test("classifies fetch connection failures as inconclusive", () => {
  const result = classifyNetworkFailure(new TypeError("fetch failed"));
  assert.equal(result.inconclusive, true);
  assert.equal(result.inconclusiveReason, "network");
  assert.equal(result.error, "fetch failed");
});
