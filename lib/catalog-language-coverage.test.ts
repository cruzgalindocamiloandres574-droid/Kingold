import assert from "node:assert/strict";
import test from "node:test";
import { getInitialSpanishSubtitleIndex, getPlayerAudioLanguageNote, getSpanishSubtitleDisplayLabel, hasLatinSpanishAudio, hasRequiredLanguageCoverage } from "./catalog-language-coverage.ts";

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
  verified: true,
}];

test("player defaults only to complete verified Spanish tracks", () => {
  assert.equal(getInitialSpanishSubtitleIndex({
    hasLatinSpanish: false,
    subtitleTracks: [
      { label: "Español", language: "es-419", src: "/api/subtitles/latin-default", verified: true, isDefault: true },
      { label: "English", language: "en", src: "/api/subtitles/english", verified: true },
    ],
  }), 0);
  assert.equal(getInitialSpanishSubtitleIndex({
    hasLatinSpanish: false,
    audioLanguages: ["en"],
    subtitleTracks: [
      { label: "English", language: "en", src: "/api/subtitles/english-default", verified: true, isDefault: true },
      { label: "Español", language: "es-419", src: "/api/subtitles/spanish", verified: true },
    ],
  }), 1);
  assert.equal(getInitialSpanishSubtitleIndex({
    hasLatinSpanish: true,
    audioLanguages: ["es-419"],
    audioTracks: verifiedAudio,
    subtitleTracks: [{ label: "Español", language: "es-419", src: "/api/subtitles/latin", verified: true }],
  }), -1);
  assert.equal(getInitialSpanishSubtitleIndex({
    hasLatinSpanish: true,
    audioLanguages: ["es-CO"],
    languageVerificationStatus: "verified_original_audio",
    subtitleTracks: [{ label: "Español", language: "es-419", src: "/api/subtitles/verified", verified: true }],
  }), -1);
  assert.equal(getInitialSpanishSubtitleIndex({
    hasLatinSpanish: true,
    audioLanguages: ["es-CO"],
    languageVerificationStatus: "pending_audio_sample_review",
    subtitleTracks: [{ label: "Español", language: "es-419", src: "/api/subtitles/pending-audio", verified: true }],
  }), 0);
});

test("unverified or partial default subtitles are ignored in favor of verified Spanish", () => {
  assert.equal(getInitialSpanishSubtitleIndex({
    hasLatinSpanish: false,
    audioLanguages: ["en"],
    subtitleTracks: [
      { label: "English", language: "en", src: "/api/subtitles/unverified-default", isDefault: true },
      { label: "Español completo", language: "es-419", src: "/api/subtitles/complete", verified: true },
    ],
  }), 1);
  assert.equal(getInitialSpanishSubtitleIndex({
    hasLatinSpanish: false,
    audioLanguages: ["en"],
    subtitleTracks: [
      { label: "Español parcial", language: "es-419", src: "/api/subtitles/partial-default", verified: true, isDefault: true },
      { label: "Español completo", language: "es-419", src: "/api/subtitles/complete", verified: true },
    ],
  }), 1);
  assert.equal(getInitialSpanishSubtitleIndex({
    hasLatinSpanish: true,
    audioLanguages: ["es-CO"],
    languageVerificationStatus: "verified_original_audio",
    subtitleTracks: [
      { label: "Español parcial", language: "es-419", src: "/api/subtitles/partial-default", verified: true, isDefault: true },
      { label: "Español completo", language: "es-419", src: "/api/subtitles/complete", verified: true },
    ],
  }), -1);
});

test("player automatically selects only verified complete Spanish subtitles when Latin audio is unavailable", () => {
  assert.equal(getInitialSpanishSubtitleIndex({
    hasLatinSpanish: false,
    audioLanguages: ["en"],
    subtitleTracks: [
      { label: "Español (parcial)", language: "es-419", src: "/api/subtitles/partial", verified: true },
      { label: "Español", language: "es", src: "/api/subtitles/unverified" },
      { label: "Español latinoamericano", language: "es-419", src: "/api/subtitles/complete", verified: true },
    ],
  }), 2);
  assert.equal(getInitialSpanishSubtitleIndex({
    hasLatinSpanish: false,
    audioLanguages: ["es-ES"],
    subtitleTracks: [{ label: "Español latinoamericano", language: "es-419", src: "/api/subtitles/es-419", verified: true }],
  }), 0);
  assert.equal(getInitialSpanishSubtitleIndex({ hasLatinSpanish: false, audioLanguages: ["en"], subtitleTracks: [] }), -1);
});

test("provider-declared Latin audio remains pending until its language evidence is verified", () => {
  assert.equal(hasLatinSpanishAudio({
    hasLatinSpanish: true,
    audioLanguages: ["es-CO"],
    languageVerificationStatus: "pending_audio_sample_review",
  }), false);
  assert.equal(hasLatinSpanishAudio({
    hasLatinSpanish: true,
    audioLanguages: ["es-CO"],
    languageVerificationStatus: "verified_original_audio",
  }), true);
  assert.equal(hasLatinSpanishAudio({ audioTracks: verifiedAudio }), true);
});

test("pending provider-declared Latin audio needs verified Spanish subtitles for catalogue coverage", () => {
  assert.equal(hasRequiredLanguageCoverage({
    contentType: "short",
    hasLatinSpanish: true,
    audioLanguages: ["es-CO"],
    languageVerificationStatus: "pending_audio_sample_review",
  }), false);
  assert.equal(hasRequiredLanguageCoverage({
    contentType: "short",
    hasLatinSpanish: true,
    audioLanguages: ["es-CO"],
    languageVerificationStatus: "pending_audio_sample_review",
    subtitleTracks: spanishSubtitles,
  }), true);
});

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

test("generic LibriVox Spanish MP3 sections do not pass the Latin-audio gate", () => {
  const libriVoxSpanishTracks = [{
    label: "01 · Capítulo primero",
    language: "es",
    url: "https://archive.org/download/example/01.mp3",
  }];

  assert.equal(hasLatinSpanishAudio({
    hasLatinSpanish: false,
    audioLanguages: ["es"],
    audioTracks: libriVoxSpanishTracks,
  }), false);
  assert.equal(hasRequiredLanguageCoverage({
    contentType: "audiobook",
    hasLatinSpanish: false,
    audioLanguages: ["es"],
    audioTracks: libriVoxSpanishTracks,
  }), false);
  assert.equal(getPlayerAudioLanguageNote({
    hasLatinSpanish: false,
    audioLanguages: ["es"],
    audioTracks: libriVoxSpanishTracks,
  }), "La fuente declara audio en español; la variante regional aún no está verificada.");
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

test("manga requires a separate regional Latin Spanish edition-language tag", () => {
  assert.equal(hasRequiredLanguageCoverage({ contentType: "manga", editionLanguage: "es-MX" }), true);
  assert.equal(hasRequiredLanguageCoverage({ contentType: "manga", editionLanguage: "es-419" }), true);
  assert.equal(hasRequiredLanguageCoverage({ contentType: "manga", editionLanguage: "es" }), false);
  assert.equal(hasRequiredLanguageCoverage({ contentType: "manga", editionLanguage: null }), false);
});

test("unknown catalogue types fail closed instead of bypassing language coverage", () => {
  assert.equal(hasRequiredLanguageCoverage({ contentType: "other" }), false);
});

test("unverified or partial Spanish subtitles never satisfy coverage", () => {
  assert.equal(hasRequiredLanguageCoverage({
    contentType: "movie",
    subtitleTracks: [{ label: "Español", language: "es", src: "/api/subtitles/unverified" }],
  }), false);
  assert.equal(hasRequiredLanguageCoverage({
    contentType: "movie",
    subtitleTracks: [{ label: "Español (parcial)", language: "es", src: "/api/subtitles/partial", verified: true }],
  }), false);
  assert.equal(hasRequiredLanguageCoverage({
    contentType: "movie",
    subtitleTracks: [{ label: "Spanish preview", language: "es", src: "/api/subtitles/preview", verified: true }],
  }), false);
});


test("subtitle badges distinguish Latin American Spanish from generic Spanish", () => {
  assert.equal(getSpanishSubtitleDisplayLabel([{
    label: "Español latinoamericano (subtítulos completos)",
    language: "es",
    src: "/api/subtitles/latin",
    verified: true,
  }]), "SUBTÍTULOS LATINOAMERICANOS");
  assert.equal(getSpanishSubtitleDisplayLabel([{
    label: "Español latinoamericano (es-419, subtítulos descriptivos)",
    language: "es-419",
    src: "/api/subtitles/latin-descriptive",
    verified: true,
  }]), "SUBTÍTULOS DESCRIPTIVOS EN ESPAÑOL");
  assert.equal(getSpanishSubtitleDisplayLabel([{
    label: "Español (subtítulos completos)",
    language: "es-MX",
    src: "/api/subtitles/mexican",
    verified: true,
  }]), "SUBTÍTULOS LATINOAMERICANOS");
  assert.equal(getSpanishSubtitleDisplayLabel(spanishSubtitles), "SUBTÍTULOS EN ESPAÑOL");
});

test("descriptive subtitles without spoken dialogue are not presented as dialogue captions", () => {
  assert.equal(getSpanishSubtitleDisplayLabel([{
    label: "Español (subtítulos descriptivos; sin diálogo hablado)",
    language: "es",
    src: "/api/subtitles/descriptive",
    verified: true,
  }]), "SUBTÍTULOS DESCRIPTIVOS EN ESPAÑOL");
});

test("unverified and incomplete subtitle tracks do not receive a public language badge", () => {
  assert.equal(getSpanishSubtitleDisplayLabel([{
    label: "Español",
    language: "es",
    src: "/api/subtitles/unverified",
  }]), null);
  assert.equal(getSpanishSubtitleDisplayLabel([{
    label: "Español (parcial)",
    language: "es",
    src: "/api/subtitles/partial",
    verified: true,
  }]), null);
});

test("player identifies original Latin audio verified from source evidence", () => {
  assert.equal(getPlayerAudioLanguageNote({
    hasLatinSpanish: true,
    audioLanguages: ["es-CO"],
    languageVerificationStatus: "verified_original_audio",
  }), "Audio original latinoamericano verificado por la evidencia de la fuente.");
});

test("player keeps provider-declared Latin audio pending when there is no audio verification", () => {
  assert.equal(getPlayerAudioLanguageNote({
    hasLatinSpanish: true,
    audioLanguages: ["es-CO"],
    languageVerificationStatus: null,
  }), "La ficha declara audio en español latinoamericano; la verificación auditiva sigue pendiente.");
});

test("player distinguishes a verified direct Latin audio track", () => {
  assert.equal(getPlayerAudioLanguageNote({
    audioTracks: verifiedAudio,
    audioLanguages: ["en"],
  }), "Pista de audio latino verificada y disponible como pista directa.");
});

test("player does not mark unverified Rioplatense source language as verified audio", () => {
  assert.equal(getPlayerAudioLanguageNote({
    hasLatinSpanish: true,
    audioLanguages: ["es-AR"],
    languageVerificationStatus: null,
  }), "La fuente declara audio original en español rioplatense; la verificación auditiva sigue pendiente.");
});
