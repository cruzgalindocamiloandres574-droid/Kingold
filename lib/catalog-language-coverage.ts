import { hasProviderDeclaredLatinSpanish, hasVerifiedLatinSpanishTrack, isLatinSpanishLanguage } from "./safe-media-url.ts";
import { normalizeSafeSubtitleTracks } from "./safe-subtitle-track.ts";

export const AUDIOVISUAL_CONTENT_TYPES = [
  "movie",
  "series",
  "anime",
  "documentary",
  "short",
  "concert",
] as const;

export const LATIN_AUDIO_ONLY_CONTENT_TYPES = ["podcast", "audiobook"] as const;

export type LanguageCoverageInput = {
  contentType: string;
  editionLanguage?: string | null;
  hasLatinSpanish?: boolean | null;
  audioLanguages?: unknown;
  audioTracks?: unknown;
  subtitleTracks?: unknown;
};

export function hasLatinSpanishAudio(input: Pick<
  LanguageCoverageInput,
  "hasLatinSpanish" | "audioLanguages" | "audioTracks"
>): boolean {
  const verifiedDirectTrack = hasVerifiedLatinSpanishTrack(input.audioTracks);
  const verifiedEmbeddedLanguage = input.hasLatinSpanish === true
    && hasProviderDeclaredLatinSpanish(input.audioLanguages);
  return verifiedDirectTrack || verifiedEmbeddedLanguage;
}

/** Explain the audio language evidence accurately in the player. */
export function getPlayerAudioLanguageNote(input: Pick<
  LanguageCoverageInput,
  "hasLatinSpanish" | "audioLanguages" | "audioTracks"
> & { languageVerificationStatus?: string | null }): string {
  if (hasVerifiedLatinSpanishTrack(input.audioTracks)) {
    return "Pista de audio latino verificada y disponible como pista directa.";
  }

  const languages = Array.isArray(input.audioLanguages)
    ? input.audioLanguages.filter((value): value is string => typeof value === "string")
    : [];
  const hasProviderLatinAudio = hasProviderDeclaredLatinSpanish(languages);
  const hasVerifiedOriginalAudio = typeof input.languageVerificationStatus === "string"
    && input.languageVerificationStatus.startsWith("verified_");

  if (input.hasLatinSpanish === true && hasProviderLatinAudio && hasVerifiedOriginalAudio) {
    return "Audio original latinoamericano verificado por la evidencia de la fuente.";
  }
  if (languages.some((language) => language.toLowerCase() === "es-ar")) {
    return "La fuente declara audio original en español rioplatense; la verificación auditiva sigue pendiente.";
  }
  if (hasProviderLatinAudio) {
    return "La ficha declara audio en español latinoamericano; la verificación auditiva sigue pendiente.";
  }
  if (languages.some((language) => /^es(?:-|$)/i.test(language))) {
    return "La fuente declara audio en español; la variante regional aún no está verificada.";
  }
  return "Audio de la fuente (idioma por verificar).";
}

const INCOMPLETE_SUBTITLE_LABEL = /(?:parcial|incomplet[oa]|partial|incomplete|preview|muestra|sample|fragmento)/i;
const DESCRIPTIVE_SUBTITLE_LABEL = /(?:descriptiv|sin diálogo|no dialogue)/i;
const LATIN_AMERICAN_SUBTITLE_LABEL = /(?:latinoamerican|latinoamericano|es-419)/i;

function isUsableVerifiedSubtitleTrack(track: ReturnType<typeof normalizeSafeSubtitleTracks>[number]): boolean {
  return track.verified === true
    && track.language !== "und"
    && !INCOMPLETE_SUBTITLE_LABEL.test(track.label);
}

function isUsableSpanishSubtitleTrack(track: ReturnType<typeof normalizeSafeSubtitleTracks>[number]): boolean {
  return isUsableVerifiedSubtitleTrack(track)
    && /^es(?:-|$)/i.test(track.language);
}

/** Select an explicit default, or complete verified Spanish subtitles when Latin audio is unavailable. */
export function getInitialSpanishSubtitleIndex(input: Pick<
  LanguageCoverageInput,
  "hasLatinSpanish" | "audioLanguages" | "audioTracks" | "subtitleTracks"
> & { languageVerificationStatus?: string | null }): number {
  const tracks = normalizeSafeSubtitleTracks(input.subtitleTracks);
  const defaultIndex = tracks.findIndex((track) =>
    track.isDefault === true && isUsableVerifiedSubtitleTrack(track)
  );
  if (defaultIndex >= 0) return defaultIndex;

  const hasVerifiedLatinAudio = hasVerifiedLatinSpanishTrack(input.audioTracks)
    || (
      input.hasLatinSpanish === true
      && hasProviderDeclaredLatinSpanish(input.audioLanguages)
      && typeof input.languageVerificationStatus === "string"
      && input.languageVerificationStatus.startsWith("verified_")
    );

  if (hasVerifiedLatinAudio) return -1;
  return tracks.findIndex(isUsableSpanishSubtitleTrack);
}

export function getSpanishSubtitleDisplayLabel(value: unknown): string | null {
  const track = normalizeSafeSubtitleTracks(value).find(isUsableSpanishSubtitleTrack);
  if (!track) return null;

  if (DESCRIPTIVE_SUBTITLE_LABEL.test(track.label)) {
    return "SUBTÍTULOS DESCRIPTIVOS EN ESPAÑOL";
  }
  if (isLatinSpanishLanguage(track.language) || LATIN_AMERICAN_SUBTITLE_LABEL.test(track.label)) {
    return "SUBTÍTULOS LATINOAMERICANOS";
  }
  return "SUBTÍTULOS EN ESPAÑOL";
}

export function hasSpanishSubtitleTrack(value: unknown): boolean {
  return getSpanishSubtitleDisplayLabel(value) !== null;
}

/**
 * Public audiovisual titles need Latin-American Spanish audio or a usable
 * Spanish subtitle adapter. Spoken-audio sections require Latin audio because
 * subtitles are not a meaningful substitute for an audiobook or podcast.
 * Manga needs a separately verified edition-language tag; original language
 * metadata does not establish the language of the published translation.
 */
export function hasRequiredLanguageCoverage(input: LanguageCoverageInput): boolean {
  const hasLatinAudio = hasLatinSpanishAudio(input);
  if ((AUDIOVISUAL_CONTENT_TYPES as readonly string[]).includes(input.contentType)) {
    return hasLatinAudio || hasSpanishSubtitleTrack(input.subtitleTracks);
  }
  if ((LATIN_AUDIO_ONLY_CONTENT_TYPES as readonly string[]).includes(input.contentType)) {
    return hasLatinAudio;
  }
  if (input.contentType === "manga") {
    return isLatinSpanishLanguage(input.editionLanguage);
  }
  return false;
}
