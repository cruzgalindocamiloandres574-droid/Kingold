import assert from "node:assert/strict";
import test from "node:test";
import {
  hasUnresolvedRightsReview,
  shouldHidePlayableMediaForNonAdmin,
} from "./catalog-rights-visibility.ts";

test("hides playable media with an unresolved rights-review note from non-admin viewers", () => {
  assert.equal(
    shouldHidePlayableMediaForNonAdmin({
      metadata: { rights_review_note: "Confirm restoration rights." },
      hasPlayableMedia: true,
      isAdmin: false,
    }),
    true,
  );
});

test("also blocks a pending commercial-reuse review note", () => {
  assert.equal(
    shouldHidePlayableMediaForNonAdmin({
      metadata: { commercial_reuse_review_note: "Music rights need confirmation." },
      hasPlayableMedia: true,
      isAdmin: false,
    }),
    true,
  );
});

test("keeps metadata-only pending records visible even when their metadata has rights notes", () => {
  assert.equal(
    shouldHidePlayableMediaForNonAdmin({
      metadata: { rights_review_note: "CC0 applies to metadata only." },
      hasPlayableMedia: false,
      isAdmin: false,
    }),
    false,
  );
});

test("keeps flagged media visible to administrators for review", () => {
  assert.equal(
    shouldHidePlayableMediaForNonAdmin({
      metadata: { rights_review_note: "Confirm the master rights." },
      hasPlayableMedia: true,
      isAdmin: true,
    }),
    false,
  );
});

test("does not block metadata with absent, blank, or malformed notes", () => {
  assert.equal(hasUnresolvedRightsReview({ rights_review_note: "  " }), false);
  assert.equal(hasUnresolvedRightsReview({ commercial_reuse_review_note: null }), false);
  assert.equal(hasUnresolvedRightsReview(null), false);
  assert.equal(hasUnresolvedRightsReview([]), false);
  assert.equal(hasUnresolvedRightsReview("invalid"), false);
  assert.equal(hasUnresolvedRightsReview({}), false);
});
