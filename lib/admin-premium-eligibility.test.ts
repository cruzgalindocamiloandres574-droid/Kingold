import assert from "node:assert/strict";
import test from "node:test";
import { canMarkAdminContentPremium } from "./admin-premium-eligibility.ts";

const eligible = {
  published: true,
  status: "available",
  video_url: "https://media.example/title.mp4",
  fallback_video_url: null,
  audio_url: null,
  audio_tracks: [],
  content_metadata: {
    commercial_reuse_permitted: true,
    commercial_reuse_basis: "Written permission covers commercial streaming and all embedded audiovisual components.",
    license_basis: "CC BY 4.0",
    license_url: "https://media.example/license",
  },
};

test("allows Premium only when publication, playable media, and rights evidence are complete", () => {
  assert.equal(canMarkAdminContentPremium(eligible), true);
});

test("rejects unpublished or unavailable content", () => {
  assert.equal(canMarkAdminContentPremium({ ...eligible, published: false }), false);
  assert.equal(canMarkAdminContentPremium({ ...eligible, status: "soon" }), false);
});

test("rejects missing commercial permission, basis, license, or HTTPS evidence", () => {
  assert.equal(canMarkAdminContentPremium({
    ...eligible,
    content_metadata: { ...eligible.content_metadata, commercial_reuse_permitted: false },
  }), false);
  assert.equal(canMarkAdminContentPremium({
    ...eligible,
    content_metadata: { ...eligible.content_metadata, commercial_reuse_basis: " " },
  }), false);
  assert.equal(canMarkAdminContentPremium({
    ...eligible,
    content_metadata: { ...eligible.content_metadata, license_basis: "" },
  }), false);
  assert.equal(canMarkAdminContentPremium({
    ...eligible,
    content_metadata: { ...eligible.content_metadata, license_url: "http://media.example/license" },
  }), false);
});

test("rejects unsafe evidence URLs with credentials, non-standard ports, or local destinations", () => {
  for (const licenseUrl of [
    "https://user:pass@media.example/license",
    "https://media.example:8443/license",
    "https://localhost/license",
    "https://admin.localhost/license",
    "https://service.local/license",
    "https://metadata.internal/license",
    "https://127.0.0.1/license",
    "https://192.168.1.10/license",
    "https://[::1]/license",
    "https://intranet/license",
  ]) {
    assert.equal(canMarkAdminContentPremium({
      ...eligible,
      content_metadata: { ...eligible.content_metadata, license_url: licenseUrl },
    }), false, licenseUrl);
  }
});

test("rejects mixed evidence when any populated evidence URL is unsafe", () => {
  assert.equal(canMarkAdminContentPremium({
    ...eligible,
    content_metadata: {
      ...eligible.content_metadata,
      source_page_url: "https://media.example/source",
      license_url: "https://localhost/license",
    },
  }), false);
  assert.equal(canMarkAdminContentPremium({
    ...eligible,
    content_metadata: {
      ...eligible.content_metadata,
      source_page_url: "https://media.example/source",
      rights_evidence_url: "https://media.example:8443/evidence",
    },
  }), false);
});

test("rejects content with unresolved rights-review notes even when all other requirements pass", () => {
  assert.equal(canMarkAdminContentPremium({
    ...eligible,
    content_metadata: { ...eligible.content_metadata, rights_review_note: "Confirm soundtrack rights." },
  }), false);
  assert.equal(canMarkAdminContentPremium({
    ...eligible,
    content_metadata: { ...eligible.content_metadata, commercial_reuse_review_note: "Verify performer releases." },
  }), false);
  assert.equal(canMarkAdminContentPremium({
    ...eligible,
    content_metadata: { ...eligible.content_metadata, rights_review_note: "  " },
  }), true);
});

test("rejects titles without a supported direct media source", () => {
  assert.equal(canMarkAdminContentPremium({
    ...eligible,
    video_url: "https://media.example/watch/title",
  }), false);
});

test("allows verified private Storage uploads as a playable Premium source", () => {
  assert.equal(canMarkAdminContentPremium({
    ...eligible,
    video_url: null,
    content_metadata: {
      ...eligible.content_metadata,
      storage_bucket: "noir-media",
      storage_path: "catalog/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa/bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb-film.mp4",
      storage_media_type: "video",
    },
  }), true);
  assert.equal(canMarkAdminContentPremium({
    ...eligible,
    video_url: null,
    content_metadata: {
      ...eligible.content_metadata,
      storage_bucket: "noir-media",
      storage_path: "../outside/movie.mp4",
      storage_media_type: "video",
    },
  }), false);
});
