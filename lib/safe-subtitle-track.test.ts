import assert from "node:assert/strict";
import test from "node:test";
import { normalizeSafeSubtitleTracks } from "./safe-subtitle-track.ts";

test("accepts the current same-origin subtitle adapter routes", () => {
  assert.deepEqual(normalizeSafeSubtitleTracks([
    { src: "/api/subtitles/dominion", label: "Español latinoamericano", language: "es-419", isDefault: true, verified: true },
    { src: "/api/subtitles/sintel", label: "Español (parcial)", language: "es" },
  ]), [
    { src: "/api/subtitles/dominion", label: "Español latinoamericano", language: "es-419", isDefault: true, verified: true },
    { src: "/api/subtitles/sintel", label: "Español (parcial)", language: "es" },
  ]);
});

test("rejects remote, scheme-relative, traversal, query and fragment sources", () => {
  const tracks = normalizeSafeSubtitleTracks([
    { src: "https://evil.example/captions.vtt", label: "Remote" },
    { src: "//evil.example/captions.vtt", label: "Protocol relative" },
    { src: "/api/subtitles/../admin", label: "Traversal" },
    { src: "/api/subtitles/sintel?next=https://evil.example", label: "Query" },
    { src: "/api/subtitles/sintel#fragment", label: "Fragment" },
    { src: "/api/subtitles/%2e%2e/admin", label: "Encoded traversal" },
    { src: "/other/sintel.vtt", label: "Wrong route" },
  ]);
  assert.deepEqual(tracks, []);
});

test("ignores malformed entries and deduplicates sources", () => {
  assert.deepEqual(normalizeSafeSubtitleTracks([
    null,
    "not an object",
    [],
    { src: 42 },
    { src: "/api/subtitles/sintel", label: "First", language: "es" },
    { src: "/api/subtitles/sintel", label: "Duplicate", language: "es-419" },
  ]), [
    { src: "/api/subtitles/sintel", label: "First", language: "es" },
  ]);
});

test("bounds label and language data and accepts only a valid language tag", () => {
  assert.deepEqual(normalizeSafeSubtitleTracks([
    { src: "/api/subtitles/dominion", label: "x".repeat(121), language: "not a language tag", isDefault: "true" },
  ]), [
    { src: "/api/subtitles/dominion", label: "Subtítulos", language: "und" },
  ]);
});

test("caps the number of returned subtitle tracks", () => {
  const input = Array.from({ length: 15 }, (_, index) => ({
    src: "/api/subtitles/track-" + index,
    label: "Track " + index,
    language: "es",
  }));
  assert.equal(normalizeSafeSubtitleTracks(input).length, 12);
  assert.deepEqual(normalizeSafeSubtitleTracks(null), []);
  assert.deepEqual(normalizeSafeSubtitleTracks({ src: "/api/subtitles/sintel" }), []);
});

test("preserves only an explicitly verified complete subtitle flag", () => {
  assert.deepEqual(normalizeSafeSubtitleTracks([
    { src: "/api/subtitles/full-es", label: "Español completo", language: "es", verified: true },
    { src: "/api/subtitles/partial-es", label: "Español parcial", language: "es", verified: true },
    { src: "/api/subtitles/unverified-es", label: "Español", language: "es", verified: "true" },
  ]), [
    { src: "/api/subtitles/full-es", label: "Español completo", language: "es", verified: true },
    { src: "/api/subtitles/partial-es", label: "Español parcial", language: "es", verified: true },
    { src: "/api/subtitles/unverified-es", label: "Español", language: "es" },
  ]);
});
