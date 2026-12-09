import assert from "node:assert/strict";
import test from "node:test";
import { normalizeSafeAudioChapters } from "./safe-audio-chapters.ts";

test("keeps valid audiobook chapters and normalizes whitespace", () => {
  assert.deepEqual(normalizeSafeAudioChapters([
    { title: "  Prólogo  ", start_seconds: 0, end_seconds: 45.5 },
    { title: "Capítulo 1", start_seconds: 45.5, end_seconds: 900 },
  ]), [
    { title: "Prólogo", startSeconds: 0, endSeconds: 45.5 },
    { title: "Capítulo 1", startSeconds: 45.5, endSeconds: 900 },
  ]);
});

test("rejects malformed, unsafe, empty, oversized and invalid-time chapters", () => {
  assert.deepEqual(normalizeSafeAudioChapters([
    null,
    "invalid",
    [],
    { title: "Missing times" },
    { title: "", start_seconds: 0, end_seconds: 10 },
    { title: "Negative start", start_seconds: -1, end_seconds: 10 },
    { title: "Zero duration", start_seconds: 10, end_seconds: 10 },
    { title: "Reversed", start_seconds: 20, end_seconds: 10 },
    { title: "Infinity", start_seconds: 0, end_seconds: Infinity },
    { title: "Not a number", start_seconds: 0, end_seconds: "soon" },
    { title: "x".repeat(161), start_seconds: 0, end_seconds: 10 },
  ]), []);
});

test("limits the amount of chapter metadata rendered on mobile", () => {
  const chapters = Array.from({ length: 650 }, (_, index) => ({
    title: "Chapter " + index,
    start_seconds: index * 60,
    end_seconds: (index + 1) * 60,
  }));

  assert.equal(normalizeSafeAudioChapters(chapters).length, 500);
  assert.deepEqual(normalizeSafeAudioChapters(null), []);
  assert.deepEqual(normalizeSafeAudioChapters({ chapters: [] }), []);
});
