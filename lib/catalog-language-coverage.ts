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

const INCOMPLETE_SUBTITLE_LABEL = /(?:parcial|incomplet[oa]|partial|incomplete|preview|muestra|sample|fragmento)/i;

export function hasSpanishSubtitleTrack(value: unknown): boolean {
  return normalizeSafeSubtitleTracks(value).some((track) =>
    track.verified === true
    && /^es(?:-|$)/i.test(track.language)
    && !INCOMPLETE_SUBTITLE_LABEL.test(track.label)
  );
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
