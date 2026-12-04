import assert from "node:assert/strict";
import test from "node:test";
import { hasSafePremiumPlayback } from "./premium-playback-readiness.ts";

test("accepts supported direct HTTPS video and audio formats", () => {
  assert.equal(hasSafePremiumPlayback({ video_url: "https://media.example/title.mp4" }), true);
  assert.equal(hasSafePremiumPlayback({ fallback_video_url: "https://media.example/title.webm?token=abc" }), true);
  assert.equal(hasSafePremiumPlayback({ audio_url: "https://media.example/title.m4a" }), true);
});

test("accepts any valid selectable audio track, not only the first track", () => {
  assert.equal(hasSafePremiumPlayback({
    audio_tracks: [{ url: "https://media.example/bad.txt" }, { url: "https://media.example/latino.mp3" }],
  }), true);
});

test("accepts only allowlisted provider embeds", () => {
  assert.equal(hasSafePremiumPlayback({
    content_metadata: { external_embed_url: "https://www.youtube-nocookie.com/embed/AbCdEf12345" },
  }), true);
  assert.equal(hasSafePremiumPlayback({
    content_metadata: { external_embed_url: "https://attacker.example/embed/video" },
  }), false);
});

test("rejects arbitrary HTTPS pages, insecure URLs, and unsupported file extensions", () => {
  assert.equal(hasSafePremiumPlayback({ video_url: "https://media.example/watch/123" }), false);
  assert.equal(hasSafePremiumPlayback({ video_url: "http://media.example/title.mp4" }), false);
  assert.equal(hasSafePremiumPlayback({ audio_url: "https://media.example/title.exe" }), false);
  assert.equal(hasSafePremiumPlayback({ content_metadata: { external_embed_url: "https://attacker.example" } }), false);
});

test("rejects Premium media with unresolved rights review notes", () => {
  const video = "https://media.example/title.mp4";
  assert.equal(hasSafePremiumPlayback({
    video_url: video,
    content_metadata: { rights_review_note: "Confirm ownership before commercial use." },
  }), false);
  assert.equal(hasSafePremiumPlayback({
    video_url: video,
    content_metadata: { commercial_reuse_review_note: "Check music rights." },
  }), false);
  assert.equal(hasSafePremiumPlayback({
    video_url: video,
    content_metadata: { rights_review_note: "   ", commercial_reuse_review_note: "" },
  }), true);
  assert.equal(hasSafePremiumPlayback({
    video_url: video,
    content_metadata: { rights_review_note: { pending: true } },
  }), false);
});
test("rejects malformed media metadata", () => {
  assert.equal(hasSafePremiumPlayback({ audio_tracks: "https://media.example/audio.mp3" }), false);
  assert.equal(hasSafePremiumPlayback({ content_metadata: ["https://media.example"] }), false);
  assert.equal(hasSafePremiumPlayback({}), false);
});
