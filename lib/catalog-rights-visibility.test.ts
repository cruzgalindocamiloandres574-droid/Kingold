import assert from "node:assert/strict";
import test from "node:test";
import {
  hasUnresolvedRightsReview,
  hasVerifiedCommercialReuseRights,
  shouldHidePlayableMediaForNonAdmin,
} from "./catalog-rights-visibility.ts";

const verifiedRights = {
  commercial_reuse_permitted: true,
  commercial_reuse_basis: "The identified rights holder authorizes commercial streaming of this exact media file.",
  license_basis: "The exact media file is covered by the stated commercial-use license.",
  license_url: "https://rights.example.org/license",
};

test("hides playable media without affirmative commercial reuse permission", () => {
  assert.equal(
    shouldHidePlayableMediaForNonAdmin({
      metadata: { ...verifiedRights, commercial_reuse_permitted: false },
      hasPlayableMedia: true,
      isAdmin: false,
    }),
    true,
  );
});

test("hides playable media when the rights or license basis is missing", () => {
  assert.equal(hasVerifiedCommercialReuseRights({ ...verifiedRights, commercial_reuse_basis: " " }), false);
  assert.equal(hasVerifiedCommercialReuseRights({ ...verifiedRights, license_basis: null }), false);
  assert.equal(
    shouldHidePlayableMediaForNonAdmin({
      metadata: { commercial_reuse_permitted: true },
      hasPlayableMedia: true,
      isAdmin: false,
    }),
    true,
  );
});

test("requires an HTTPS evidence URL without embedded credentials", () => {
  assert.equal(hasVerifiedCommercialReuseRights({ ...verifiedRights, license_url: "http://rights.example.org/license" }), false);
  assert.equal(hasVerifiedCommercialReuseRights({ ...verifiedRights, license_url: "https://user:pass@rights.example.org/license" }), false);
  assert.equal(hasVerifiedCommercialReuseRights({ ...verifiedRights, license_url: "not-a-url" }), false);
});

test("rejects local, IP and mixed safe/unsafe evidence URLs in public catalogue filtering", () => {
  for (const unsafe of [
    "https://localhost/license",
    "https://service.local/license",
    "https://metadata.internal/license",
    "https://127.0.0.1/license",
    "https://192.168.1.10/license",
    "https://rights.example.org:8443/license",
    "https://intranet/license",
  ]) {
    assert.equal(hasVerifiedCommercialReuseRights({
      ...verifiedRights,
      license_url: unsafe,
    }), false, unsafe);
  }

  assert.equal(hasVerifiedCommercialReuseRights({
    ...verifiedRights,
    source_page_url: "https://rights.example.org/valid-source",
    license_url: "https://localhost/license",
  }), false);
});

test("hides media that still has an unresolved rights or commercial review note", () => {
  assert.equal(
    shouldHidePlayableMediaForNonAdmin({
      metadata: { ...verifiedRights, rights_review_note: "Confirm restoration rights." },
      hasPlayableMedia: true,
      isAdmin: false,
    }),
    true,
  );
  assert.equal(
    shouldHidePlayableMediaForNonAdmin({
      metadata: { ...verifiedRights, commercial_reuse_review_note: "Music rights need confirmation." },
      hasPlayableMedia: true,
      isAdmin: false,
    }),
    true,
  );
});

test("allows only media with complete rights evidence for non-admin viewers", () => {
  assert.equal(hasVerifiedCommercialReuseRights(verifiedRights), true);
  assert.equal(
    shouldHidePlayableMediaForNonAdmin({
      metadata: verifiedRights,
      hasPlayableMedia: true,
      isAdmin: false,
    }),
    false,
  );
});

test("keeps metadata-only records visible without media-rights evidence", () => {
  assert.equal(
    shouldHidePlayableMediaForNonAdmin({
      metadata: { rights_review_note: "Metadata only; source media not cleared." },
      hasPlayableMedia: false,
      isAdmin: false,
    }),
    false,
  );
});

test("administrators can inspect playable media while rights remain under review", () => {
  assert.equal(
    shouldHidePlayableMediaForNonAdmin({
      metadata: { rights_review_note: "Confirm the master rights." },
      hasPlayableMedia: true,
      isAdmin: true,
    }),
    false,
  );
});

test("treats absent, blank, and malformed review metadata safely", () => {
  assert.equal(hasUnresolvedRightsReview({ rights_review_note: "  " }), false);
  assert.equal(hasUnresolvedRightsReview({ commercial_reuse_review_note: null }), false);
  assert.equal(hasUnresolvedRightsReview(null), false);
  assert.equal(hasUnresolvedRightsReview([]), false);
  assert.equal(hasUnresolvedRightsReview("invalid"), false);
  assert.equal(hasUnresolvedRightsReview({}), false);
});
