import assert from "node:assert/strict";
import test from "node:test";
import { hasFeaturedPlaybackSurface, hasPlayerSurface } from "./player-surface.ts";

test("renders direct video and audio player surfaces", () => {
  assert.equal(hasPlayerSurface({ videoUrl: "https://media.example.org/movie.mp4" }), true);
  assert.equal(hasPlayerSurface({ audioUrl: "https://media.example.org/episode.mp3" }), true);
});

test("renders official embeds even when no external reader page is present", () => {
  assert.equal(
    hasPlayerSurface({ externalEmbedUrl: "https://www.youtube-nocookie.com/embed/abc123" }),
    true,
  );
});


test("renders a fallback-only video player surface", () => {
  assert.equal(
    hasPlayerSurface({ fallbackVideoUrl: "https://media.example.org/fallback.mp4" }),
    true,
  );
});
\ntest("renders a reader-only title with its external page", () => {
  assert.equal(hasPlayerSurface({ readerUrl: "https://reader.example.org/title/1" }), true);
});

test("does not render a player surface for empty or whitespace-only URLs", () => {
  assert.equal(hasPlayerSurface({}), false);
  assert.equal(hasPlayerSurface({ externalEmbedUrl: "   " }), false);
  assert.equal(hasPlayerSurface({ videoUrl: null, audioUrl: "" }), false);
});

test("recognizes official embeds and audio-track media as featured playback", () => {
  assert.equal(
    hasFeaturedPlaybackSurface({
      externalEmbedUrl: "https://video.blender.org/videos/embed/abc123",
    }),
    true,
  );
  assert.equal(hasFeaturedPlaybackSurface({ audioUrl: "https://media.example.org/title.mp3" }), true);
  assert.equal(hasFeaturedPlaybackSurface({ hasAudioTracks: true }), true);
  assert.equal(
    hasFeaturedPlaybackSurface({ fallbackVideoUrl: "https://media.example.org/title.mp4" }),
    true,
  );
});

test("does not feature reader-only pages or empty media values", () => {
  assert.equal(
    hasFeaturedPlaybackSurface({ readerUrl: "https://reader.example.org/title/1" }),
    false,
  );
  assert.equal(hasFeaturedPlaybackSurface({ externalEmbedUrl: " " }), false);
  assert.equal(hasFeaturedPlaybackSurface({}), false);
});
