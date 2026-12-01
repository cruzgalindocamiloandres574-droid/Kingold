import assert from "node:assert/strict";
import test from "node:test";
import { getActiveVideoUrl, hasIndependentAudioChapters } from "./player-source.ts";

test("uses primary video source by default", () => {
  assert.equal(getActiveVideoUrl({
    videoUrl: "https://media.example/main.mp4",
    fallbackVideoUrl: "https://media.example/fallback.mp4",
    selectedAudioIndex: 0,
    sourceIndex: 0,
  }), "https://media.example/main.mp4");
});

test("uses fallback video source after primary source fails", () => {
  assert.equal(getActiveVideoUrl({
    videoUrl: "https://media.example/main.mp4",
    fallbackVideoUrl: "https://media.example/fallback.mp4",
    selectedAudioIndex: 0,
    sourceIndex: 1,
  }), "https://media.example/fallback.mp4");
});

test("selects an alternate track only when a video source exists", () => {
  assert.equal(getActiveVideoUrl({
    videoUrl: "https://media.example/main.mp4",
    audioTrackUrl: "https://media.example/latino.mp4",
    selectedAudioIndex: 1,
    sourceIndex: 0,
  }), "https://media.example/latino.mp4");
});

test("does not turn a standalone audio track into a video source", () => {
  assert.equal(getActiveVideoUrl({
    audioTrackUrl: "https://media.example/audio.mp3",
    selectedAudioIndex: 1,
    sourceIndex: 0,
  }), undefined);
});

test("falls back to the available source when a selected track is missing", () => {
  assert.equal(getActiveVideoUrl({
    fallbackVideoUrl: "https://media.example/fallback.mp4",
    selectedAudioIndex: 1,
    sourceIndex: 0,
  }), "https://media.example/fallback.mp4");
});

test("only standalone multi-track audio uses chapter progress", () => {
  assert.equal(hasIndependentAudioChapters(undefined, undefined, 2), true);
  assert.equal(hasIndependentAudioChapters("https://media.example/video.mp4", undefined, 2), false);
  assert.equal(hasIndependentAudioChapters(undefined, "https://media.example/fallback.mp4", 2), false);
  assert.equal(hasIndependentAudioChapters(undefined, undefined, 1), false);
});
