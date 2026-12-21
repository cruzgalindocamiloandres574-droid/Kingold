import assert from "node:assert/strict";
import test from "node:test";
import { hasRequiredLanguageCoverage } from "./catalog-language-coverage.ts";

const verifiedAudio = [{
  label: "Español latino",
  language: "es-419",
  url: "https://media.example/audio.mp3",
  verified: true,
}];
const spanishSubtitles = [{
  label: "Español",
  language: "es",
  src: "/api/subtitles/title-123",
}];

test("audiovisual content accepts explicitly verified Latin Spanish audio", () => {
  assert.equal(hasRequiredLanguageCoverage({
    contentType: "movie",
    audioTracks: verifiedAudio,
  }), true);
});

test("audiovisual content accepts verified subtitles when Latin audio is absent", () => {
  assert.equal(hasRequiredLanguageCoverage({
    contentType: "series",
    audioLanguages: ["en"],
    subtitleTracks: spanishSubtitles,
  }), true);
});

test("generic Spanish audio is not mistaken for Latin American Spanish", () => {
  assert.equal(hasRequiredLanguageCoverage({
    contentType: "anime",
    hasLatinSpanish: true,
    audioLanguages: ["es"],
    subtitleTracks: [],
  }), false);
});

test("Spanish-from-Spain audio still needs Spanish subtitles", () => {
  assert.equal(hasRequiredLanguageCoverage({
    contentType: "documentary",
    hasLatinSpanish: false,
    audioLanguages: ["es-ES"],
    subtitleTracks: [],
  }), false);
});

test("unsafe external subtitle URLs do not satisfy the requirement", () => {
  assert.equal(hasRequiredLanguageCoverage({
    contentType: "short",
    subtitleTracks: [{
      language: "es",
      src: "https://captions.example/subtitles.vtt",
    }],
  }), false);
});

test("podcasts and audiobooks require Latin audio, not a subtitle placeholder", () => {
  assert.equal(hasRequiredLanguageCoverage({
    contentType: "podcast",
    subtitleTracks: spanishSubtitles,
  }), false);
  assert.equal(hasRequiredLanguageCoverage({
    contentType: "audiobook",
    audioTracks: verifiedAudio,
  }), true);
});

test("reading sections are not classified as audio/video content", () => {
  assert.equal(hasRequiredLanguageCoverage({
    contentType: "manga",
  }), true);
});
