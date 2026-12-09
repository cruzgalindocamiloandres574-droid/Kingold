import assert from "node:assert/strict";
import test from "node:test";
import { hasPlayerSurface } from "./player-surface.ts";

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

test("renders a reader-only title with its external page", () => {
  assert.equal(hasPlayerSurface({ readerUrl: "https://reader.example.org/title/1" }), true);
});

test("does not render a player surface for empty or whitespace-only URLs", () => {
  assert.equal(hasPlayerSurface({}), false);
  assert.equal(hasPlayerSurface({ externalEmbedUrl: "   " }), false);
  assert.equal(hasPlayerSurface({ videoUrl: null, audioUrl: "" }), false);
});
