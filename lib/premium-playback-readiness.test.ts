import assert from "node:assert/strict";
import test from "node:test";
import { hasSafePremiumPlayback } from "./premium-playback-readiness.ts";

const RIGHTS = {
  commercial_reuse_permitted: true,
  commercial_reuse_basis: "Commercial streaming permission covers this complete audiovisual work.",
  license_basis: "Creative Commons Attribution 4.0",
  license_url: "https://media.example/license",
};

test("accepts supported direct HTTPS video and audio only with complete rights evidence", () => {
  assert.equal(hasSafePremiumPlayback({
    video_url: "https://media.example/title.mp4",
    content_metadata: RIGHTS,
  }), true);
  assert.equal(hasSafePremiumPlayback({
    fallback_video_url: "https://media.example/title.webm?token=abc",
    content_metadata: RIGHTS,
  }), true);
  assert.equal(hasSafePremiumPlayback({
    audio_url: "https://media.example/title.m4a",
    content_metadata: RIGHTS,
  }), true);
});

test("accepts any valid selectable audio track, not only the first track", () => {
  assert.equal(hasSafePremiumPlayback({
    audio_tracks: [
      { url: "https://media.example/bad.txt" },
      { url: "https://media.example/latino.mp3" },
    ],
    content_metadata: RIGHTS,
  }), true);
});

test("accepts only allowlisted provider embeds with complete rights evidence", () => {
  assert.equal(hasSafePremiumPlayback({
    content_metadata: {
      ...RIGHTS,
      external_embed_url: "https://www.youtube-nocookie.com/embed/AbCdEf12345",
    },
  }), true);
  assert.equal(hasSafePremiumPlayback({
    content_metadata: {
      ...RIGHTS,
      external_embed_url: "https://attacker.example/embed/video",
    },
  }), false);
});

test("rejects arbitrary HTTPS pages, insecure URLs, and unsupported file extensions", () => {
  assert.equal(hasSafePremiumPlayback({
    video_url: "https://media.example/watch/123",
    content_metadata: RIGHTS,
  }), false);
  assert.equal(hasSafePremiumPlayback({
    video_url: "http://media.example/title.mp4",
    content_metadata: RIGHTS,
  }), false);
  assert.equal(hasSafePremiumPlayback({
    audio_url: "https://media.example/title.exe",
    content_metadata: RIGHTS,
  }), false);
  assert.equal(hasSafePremiumPlayback({
    content_metadata: {
      ...RIGHTS,
      external_embed_url: "https://attacker.example",
    },
  }), false);
});

test("rejects media without an affirmative commercial permission and complete evidence", () => {
  const video = "https://media.example/title.mp4";
  assert.equal(hasSafePremiumPlayback({ video_url: video }), false);
  assert.equal(hasSafePremiumPlayback({
    video_url: video,
    content_metadata: { ...RIGHTS, commercial_reuse_permitted: false },
  }), false);
  assert.equal(hasSafePremiumPlayback({
    video_url: video,
    content_metadata: { ...RIGHTS, commercial_reuse_basis: " " },
  }), false);
  assert.equal(hasSafePremiumPlayback({
    video_url: video,
    content_metadata: { ...RIGHTS, license_basis: "" },
  }), false);
  assert.equal(hasSafePremiumPlayback({
    video_url: video,
    content_metadata: { ...RIGHTS, license_url: "https://localhost/license" },
  }), false);
  assert.equal(hasSafePremiumPlayback({
    video_url: video,
    content_metadata: {
      ...RIGHTS,
      source_page_url: "https://media.example/source",
      rights_evidence_url: "https://media.example:8443/evidence",
    },
  }), false);
});

test("rejects Premium media with unresolved rights review notes", () => {
  const video = "https://media.example/title.mp4";
  assert.equal(hasSafePremiumPlayback({
    video_url: video,
    content_metadata: { ...RIGHTS, rights_review_note: "Confirm ownership before commercial use." },
  }), false);
  assert.equal(hasSafePremiumPlayback({
    video_url: video,
    content_metadata: { ...RIGHTS, commercial_reuse_review_note: "Check music rights." },
  }), false);
  assert.equal(hasSafePremiumPlayback({
    video_url: video,
    content_metadata: { ...RIGHTS, rights_review_note: "   ", commercial_reuse_review_note: "" },
  }), true);
  assert.equal(hasSafePremiumPlayback({
    video_url: video,
    content_metadata: { ...RIGHTS, rights_review_note: { pending: true } },
  }), false);
});

test("accepts a valid private Storage reference only when rights evidence is complete", () => {
  assert.equal(hasSafePremiumPlayback({
    content_metadata: {
      ...RIGHTS,
      storage_bucket: "noir-media",
      storage_path: "catalog/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa/bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb-film.mp4",
      storage_media_type: "video",
    },
  }), true);
  assert.equal(hasSafePremiumPlayback({
    content_metadata: {
      ...RIGHTS,
      storage_bucket: "noir-media",
      storage_path: "../outside/movie.mp4",
      storage_media_type: "video",
    },
  }), false);
});

test("rejects malformed media and metadata values", () => {
  assert.equal(hasSafePremiumPlayback({
    audio_tracks: "https://media.example/audio.mp3",
    content_metadata: RIGHTS,
  }), false);
  assert.equal(hasSafePremiumPlayback({
    content_metadata: [RIGHTS],
  }), false);
  assert.equal(hasSafePremiumPlayback({}), false);
});
