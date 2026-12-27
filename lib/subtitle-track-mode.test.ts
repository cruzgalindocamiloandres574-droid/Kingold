import assert from "node:assert/strict";
import test from "node:test";
import { syncSubtitleTrackModes } from "./subtitle-track-mode.ts";

function createTracks(count: number) {
  return Array.from({ length: count }, () => ({ mode: "disabled" as "disabled" | "showing" }));
}

test("selecting a subtitle enables only the selected browser text track", () => {
  const tracks = createTracks(3);
  syncSubtitleTrackModes(tracks, 1);
  assert.deepEqual(tracks.map((track) => track.mode), ["disabled", "showing", "disabled"]);
});

test("turning subtitles off disables every browser text track", () => {
  const tracks = createTracks(3);
  syncSubtitleTrackModes(tracks, 2);
  syncSubtitleTrackModes(tracks, -1);
  assert.deepEqual(tracks.map((track) => track.mode), ["disabled", "disabled", "disabled"]);
});

test("an out-of-range selection never enables a different subtitle", () => {
  const tracks = createTracks(2);
  syncSubtitleTrackModes(tracks, 8);
  assert.deepEqual(tracks.map((track) => track.mode), ["disabled", "disabled"]);
});
