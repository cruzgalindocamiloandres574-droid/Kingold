import assert from "node:assert/strict";
import test from "node:test";
import { getSafeAudioUrl, getSafeVideoUrl, isLatinSpanishLanguage, hasVerifiedLatinSpanishTrack, hasProviderDeclaredLatinSpanish } from "./safe-media-url.ts";

test("allows the video formats present in the current catalogue", () => {
  assert.equal(getSafeVideoUrl("https://upload.wikimedia.org/video.webm"), "https://upload.wikimedia.org/video.webm");
  assert.equal(getSafeVideoUrl("https://video.blender.org/movie.mp4?download=1"), "https://video.blender.org/movie.mp4?download=1");
});

test("allows supported audio file extensions", () => {
  for (const extension of ["mp3", "m4a", "m4b", "ogg", "opus", "wav"]) {
    assert.equal(
      getSafeAudioUrl("https://media.example/audio." + extension),
      "https://media.example/audio." + extension,
    );
  }
});

test("rejects web pages and ambiguous media URLs", () => {
  assert.equal(getSafeVideoUrl("https://example.com/watch?id=123"), undefined);
  assert.equal(getSafeVideoUrl("https://example.com/video.mov"), undefined);
  assert.equal(getSafeAudioUrl("https://example.com/podcast"), undefined);
  assert.equal(getSafeAudioUrl("https://example.com/video.mp4"), undefined);
});

test("rejects insecure URLs and URL authority tricks", () => {
  assert.equal(getSafeVideoUrl("http://example.com/video.mp4"), undefined);
  assert.equal(getSafeAudioUrl("https://user:pass@example.com/audio.mp3"), undefined);
  assert.equal(getSafeVideoUrl("https://example.com:8443/video.mp4"), undefined);
  assert.equal(getSafeAudioUrl("https://example.com/audio.mp3#fragment"), undefined);
});

test("rejects malformed and non-string values", () => {
  assert.equal(getSafeVideoUrl("not a URL"), undefined);
  assert.equal(getSafeAudioUrl(null), undefined);
  assert.equal(getSafeVideoUrl({ url: "https://example.com/video.mp4" }), undefined);
});

test("handles case-insensitive extensions but rejects oversized URLs", () => {
  assert.equal(
    getSafeVideoUrl("https://media.example/FEATURE.MP4"),
    "https://media.example/FEATURE.MP4",
  );
  assert.equal(
    getSafeAudioUrl("https://media.example/CHAPTER.M4B?download=1"),
    "https://media.example/CHAPTER.M4B?download=1",
  );
  assert.equal(getSafeVideoUrl("https://media.example/" + "a".repeat(4090) + ".mp4"), undefined);
});

test("does not accept an unsupported page just because its query contains a media suffix", () => {
  assert.equal(getSafeVideoUrl("https://media.example/watch?file=movie.mp4"), undefined);
  assert.equal(getSafeAudioUrl("https://media.example/listen?file=chapter.m4b"), undefined);
});

test("requires the supported media extension in the URL path, not only the query", () => {
  assert.equal(getSafeVideoUrl("https://media.example/watch?file=movie.mp4"), undefined);
  assert.equal(getSafeVideoUrl("https://media.example/movie.mp4?download=1"), "https://media.example/movie.mp4?download=1");
  assert.equal(getSafeAudioUrl("https://media.example/listen?file=chapter.m4b"), undefined);
  assert.equal(getSafeAudioUrl("https://media.example/chapter.m4b?download=1"), "https://media.example/chapter.m4b?download=1");
});


test("separates verified Latin Spanish tracks from provider language metadata", () => {
  assert.equal(isLatinSpanishLanguage("es-419"), true);
  assert.equal(isLatinSpanishLanguage("es-MX"), true);
  assert.equal(isLatinSpanishLanguage("es-CO"), true);
  assert.equal(isLatinSpanishLanguage("es"), false);
  assert.equal(isLatinSpanishLanguage("es-ES"), false);
  assert.equal(isLatinSpanishLanguage("en-US"), false);

  const verified = [{ url: "https://media.example/audio.m4a", language: "es-419", verified: true }];
  const unverified = [{ url: "https://media.example/audio.m4a", language: "es-419", verified: false }];
  const unsafe = [{ url: "https://media.example/watch?id=1", language: "es-419", verified: true }];
  assert.equal(hasVerifiedLatinSpanishTrack(verified), true);
  assert.equal(hasVerifiedLatinSpanishTrack(unverified), false);
  assert.equal(hasVerifiedLatinSpanishTrack(unsafe), false);
  assert.equal(hasVerifiedLatinSpanishTrack([{ url: "https://media.example/audio.m4a", language: "es", verified: true }]), false);
  assert.equal(hasProviderDeclaredLatinSpanish(["ja", "es-419", "en"]), true);
  assert.equal(hasProviderDeclaredLatinSpanish(["es"]), false);
  assert.equal(hasProviderDeclaredLatinSpanish("es-419"), false);
});
