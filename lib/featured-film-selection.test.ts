import assert from "node:assert/strict";
import test from "node:test";
import { selectFeaturedFilmByLanguageAndQuality, type FeaturedFilmCandidate } from "./featured-film-selection.ts";

type Film = FeaturedFilmCandidate & { id: string };

const film = (id: string, overrides: Partial<Film> = {}): Film => ({
  id,
  ...overrides,
});

const latinSpanishSubtitle = (label = "Español latinoamericano (subtítulos completos)") => [{
  label,
  language: "es",
  src: "/api/subtitles/latin-track",
  verified: true,
}];

const genericSpanishSubtitle = [{
  label: "Español (subtítulos completos)",
  language: "es",
  src: "/api/subtitles/spanish-track",
  verified: true,
}];

const descriptiveSpanishSubtitle = [{
  label: "Español latinoamericano (subtítulos descriptivos)",
  language: "es-419",
  src: "/api/subtitles/descriptive-track",
  verified: true,
}];

test("returns null when the playable catalogue is empty", () => {
  assert.equal(selectFeaturedFilmByLanguageAndQuality([]), null);
});

test("verified Latin Spanish audio outranks every subtitle-only title", () => {
  const subtitleOnly = film("subtitle-4k", {
    mediaResolution: "3840x2160",
    mediaBitrateBitsPerSecond: 8_000_000,
    subtitleTracks: genericSpanishSubtitle,
  });
  const LatinAudio = film("latin-audio-360p", {
    hasLatinSpanish: true,
    audioLanguages: ["es-CO"],
    languageVerificationStatus: "verified_original_audio",
    mediaResolution: "640x360",
    mediaBitrateBitsPerSecond: 600_000,
  });

  assert.equal(
    selectFeaturedFilmByLanguageAndQuality([subtitleOnly, LatinAudio])?.id,
    "latin-audio-360p",
  );
});

test("ranks Latin-audio candidates by resolution before bitrate", () => {
  const lowResolution = film("720p-fast", {
    hasLatinSpanish: true,
    audioLanguages: ["es-MX"],
    languageVerificationStatus: "verified_original_audio",
    mediaResolution: "1280x720",
    mediaBitrateBitsPerSecond: 5_000_000,
  });
  const highResolution = film("1080p", {
    hasLatinSpanish: true,
    audioLanguages: ["es-CO"],
    languageVerificationStatus: "verified_original_audio",
    mediaResolution: "1920x1080",
    mediaBitrateBitsPerSecond: 1_000_000,
  });
  const highBitrate1080p = film("1080p-higher-bitrate", {
    hasLatinSpanish: true,
    audioLanguages: ["es-419"],
    languageVerificationStatus: "verified_original_audio",
    mediaResolution: "1920x1080",
    mediaBitrateBitsPerSecond: 2_560_000,
  });

  assert.equal(
    selectFeaturedFilmByLanguageAndQuality([lowResolution, highResolution, highBitrate1080p])?.id,
    "1080p-higher-bitrate",
  );
});

test("pending Latin-audio metadata cannot outrank verified Spanish subtitles", () => {
  const pendingAudio = film("pending-audio-4k", {
    hasLatinSpanish: true,
    audioLanguages: ["es-CO"],
    languageVerificationStatus: "pending_audio_sample_review",
    mediaResolution: "3840x2160",
    mediaBitrateBitsPerSecond: 8_000_000,
  });
  const verifiedSpanishSubtitles = film("verified-spanish-720p", {
    subtitleTracks: genericSpanishSubtitle,
    mediaResolution: "1280x720",
  });

  assert.equal(
    selectFeaturedFilmByLanguageAndQuality([pendingAudio, verifiedSpanishSubtitles])?.id,
    "verified-spanish-720p",
  );
});

test("Latin American Spanish subtitles outrank generic Spanish subtitles", () => {
  const generic = film("generic-4k", {
    subtitleTracks: genericSpanishSubtitle,
    mediaResolution: "3840x2160",
  });
  const latin = film("latin-720p", {
    subtitleTracks: latinSpanishSubtitle(),
    mediaResolution: "1280x720",
  });

  assert.equal(selectFeaturedFilmByLanguageAndQuality([generic, latin])?.id, "latin-720p");
});

test("complete generic Spanish subtitles outrank descriptive captions", () => {
  const descriptive = film("descriptive-4k", {
    subtitleTracks: descriptiveSpanishSubtitle,
    mediaResolution: "3840x2160",
  });
  const completeSpanish = film("complete-spanish-720p", {
    subtitleTracks: genericSpanishSubtitle,
    mediaResolution: "1280x720",
  });

  assert.equal(
    selectFeaturedFilmByLanguageAndQuality([descriptive, completeSpanish])?.id,
    "complete-spanish-720p",
  );
});

test("descriptive Spanish captions remain a usable lower-priority fallback", () => {
  const descriptive = film("descriptive", {
    subtitleTracks: descriptiveSpanishSubtitle,
    mediaResolution: "1920x1080",
  });

  assert.equal(selectFeaturedFilmByLanguageAndQuality([descriptive])?.id, "descriptive");
});

test("unclassified candidates fall back to the best available media quality", () => {
  const low = film("low", { mediaResolution: "640x360" });
  const high = film("high", { mediaResolution: "1920x1080", mediaBitrateBitsPerSecond: 1_200_000 });

  assert.equal(selectFeaturedFilmByLanguageAndQuality([low, high])?.id, "high");
});

test("malformed resolution and bitrate metadata safely rank as zero", () => {
  const malformed = film("malformed", {
    hasLatinSpanish: true,
    audioLanguages: ["es-AR"],
    languageVerificationStatus: "verified_original_audio",
    mediaResolution: "unknown",
    mediaBitrateBitsPerSecond: Number.NaN,
  });
  const valid = film("valid", {
    hasLatinSpanish: true,
    audioLanguages: ["es-AR"],
    languageVerificationStatus: "verified_original_audio",
    mediaResolution: "1920x1080",
    mediaBitrateBitsPerSecond: 900_000,
  });

  assert.equal(selectFeaturedFilmByLanguageAndQuality([malformed, valid])?.id, "valid");
});
