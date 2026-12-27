import assert from "node:assert/strict";
import test from "node:test";
import { getAdminLanguageReviewBadge } from "./admin-language-review-badge.ts";

test("does not show a Latin-audio declaration when the regional flag is false", () => {
  assert.equal(getAdminLanguageReviewBadge(false, {
    language_verification_status: "pending_audio_sample_review",
  }), null);
});

test("distinguishes verified original Latin audio from a pending source declaration", () => {
  assert.deepEqual(
    getAdminLanguageReviewBadge(true, { language_verification_status: "verified_original_audio" }),
    { state: "verified", label: "AUDIO LATINO VERIFICADO" },
  );
  assert.deepEqual(
    getAdminLanguageReviewBadge(true, { language_verification_status: "pending_audio_sample_review" }),
    { state: "pending", label: "AUDIO DECLARADO · PENDIENTE DE REVISIÓN AUDITIVA" },
  );
});

test("missing or unknown verification metadata is never presented as verified", () => {
  assert.deepEqual(
    getAdminLanguageReviewBadge(true, null),
    { state: "unverified", label: "AUDIO DECLARADO · SIN VERIFICACIÓN" },
  );
  assert.deepEqual(
    getAdminLanguageReviewBadge(true, { language_verification_status: "awaiting_source" }),
    { state: "unverified", label: "AUDIO DECLARADO · SIN VERIFICACIÓN" },
  );
});
