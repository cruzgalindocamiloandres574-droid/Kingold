import assert from "node:assert/strict";
import test from "node:test";
import { normalizeSafeAudioLanguages, normalizeSafeAudioTracks, getSafeAudioUrl, getSafeVideoUrl, getSafeAudioTrackUrl, hasSafeAudioTrack, isLatinSpanishLanguage, hasVerifiedLatinSpanishTrack, hasProviderDeclaredLatinSpanish } from "./safe-media-url.ts";

test("allows the video formats present in the current catalogue", () => {
  assert.equal(getSafeVideoUrl("https://upload.wikimedia.org/video.webm"), "https://upload.wikimedia.org/video.webm");
  assert.equal(getSafeVideoUrl("https://video.blender.org/movie.mp4?download=1"), "https://video.blender.org/movie.mp4?download=1");
  assert.equal(getSafeVideoUrl("https://archive.org/download/example/film.mov"), "https://archive.org/download/example/film.mov");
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
  assert.equal(getSafeVideoUrl("https://example.com/video.mkv"), undefined);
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
  assert.equal(
    getSafeVideoUrl("https://archive.org/films/MASTER.MOV"),
    "https://archive.org/films/MASTER.MOV",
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


test("checks every audio track and ignores malformed or unsafe entries", () => {
  const tracks = [
    null,
    "not-an-object",
    { url: "https://media.example/watch?file=chapter.mp3" },
    { url: "http://media.example/chapter.mp3" },
    { url: "https://media.example/chapter.mp3#fragment" },
    { url: "https://media.example/chapter.mp3", language: "en" },
    { url: "https://media.example/CHAPTER.M4B?download=1", language: "es-419" },
  ];

  assert.equal(getSafeAudioTrackUrl(tracks[0]), undefined);
  assert.equal(getSafeAudioTrackUrl(tracks[1]), undefined);
  assert.equal(getSafeAudioTrackUrl(tracks[2]), undefined);
  assert.equal(getSafeAudioTrackUrl(tracks[5]), "https://media.example/chapter.mp3");
  assert.equal(hasSafeAudioTrack(tracks), true);
  assert.equal(hasSafeAudioTrack(tracks.slice(0, 5)), false);
  assert.equal(hasSafeAudioTrack(null), false);
  assert.equal(hasSafeAudioTrack({ url: "https://media.example/chapter.mp3" }), false);
});


test("normalizes audio track metadata and bounds the number of player choices", () => {
  const tracks = normalizeSafeAudioTracks([
    null,
    "invalid",
    { url: "javascript:alert(1)", label: "Unsafe" },
    { url: "https://cdn.example/audio.mp3", label: "  Español latino  ", language: "es-419", verified: true },
    { url: "https://cdn.example/audio.mp3", label: "Duplicate", language: "es" },
    { url: "https://cdn.example/second.m4a", label: "x".repeat(121), language: "not a language", verified: "true" },
  ]);

  assert.deepEqual(tracks, [
    { url: "https://cdn.example/audio.mp3", label: "Español latino", language: "es-419", verified: true },
    { url: "https://cdn.example/second.m4a", label: "Pista de audio", language: "und" },
  ]);

  const many = Array.from({ length: 130 }, (_, index) => ({
    url: `https://cdn.example/track-${index}.mp3`,
    label: `Track ${index}`,
    language: "en",
  }));
  assert.equal(normalizeSafeAudioTracks(many).length, 120);
  assert.deepEqual(normalizeSafeAudioTracks(null), []);
});

test("normalizes audio language arrays without allowing malformed runtime values", () => {
  assert.deepEqual(normalizeSafeAudioLanguages([
    "es-419",
    "ES-419",
    "en",
    "not a language",
    "",
    null,
    { code: "fr" },
    "x".repeat(36),
    "pt-BR",
  ]), ["es-419", "en", "pt-BR"]);

  assert.equal(normalizeSafeAudioLanguages(Array.from({ length: 40 }, (_, i) => "es-" + String(i).padStart(2, "0"))).length, 24);
  assert.deepEqual(normalizeSafeAudioLanguages(null), []);
});


test("separates a verified playable Latin-Spanish track from provider metadata", () => {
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


test("rejects localhost, intranet and IP-literal media destinations", () => {
  const unsafeHosts = [
    "https://localhost/video.mp4",
    "https://media.localhost/video.mp4",
    "https://nas.local/video.mp4",
    "https://service.internal/video.mp4",
    "https://127.0.0.1/video.mp4",
    "https://192.168.1.10/video.mp4",
    "https://[::1]/video.mp4",
    "https://2130706433/video.mp4",
    "https://intranet/video.mp4",
    "https://media.example:443/video.mp4",
  ];

  for (const url of unsafeHosts) {
    assert.equal(getSafeVideoUrl(url), undefined, url);
    assert.equal(getSafeAudioUrl(url.replace("video.mp4", "audio.mp3")), undefined, url);
  }

  assert.equal(hasSafeAudioTrack([
    { url: "https://127.0.0.1/chapter.mp3" },
    { url: "https://media.local/chapter.mp3" },
  ]), false);
});
