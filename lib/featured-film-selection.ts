import { getSpanishSubtitleDisplayLabel, hasLatinSpanishAudio } from "./catalog-language-coverage.ts";

export type FeaturedFilmCandidate = {
  hasLatinSpanish?: boolean | null;
  audioLanguages?: unknown;
  audioTracks?: unknown;
  subtitleTracks?: unknown;
  languageVerificationStatus?: string | null;
  mediaResolution?: string;
  mediaBitrateBitsPerSecond?: number;
};

function resolutionPixels(value: unknown): number {
  if (typeof value !== "string") return 0;
  const match = value.trim().match(/^(\d{3,5})x(\d{3,5})$/i);
  if (!match) return 0;
  const width = Number(match[1]);
  const height = Number(match[2]);
  return Number.isSafeInteger(width * height) ? width * height : 0;
}

function bitrate(value: unknown): number {
  return typeof value === "number" && Number.isFinite(value) && value > 0
    ? value
    : 0;
}

function byMediaQuality<T extends FeaturedFilmCandidate>(films: readonly T[]): T[] {
  return [...films].sort((left, right) =>
    resolutionPixels(right.mediaResolution) - resolutionPixels(left.mediaResolution)
    || bitrate(right.mediaBitrateBitsPerSecond) - bitrate(left.mediaBitrateBitsPerSecond)
  );
}

/**
 * Choose a playable homepage feature without sacrificing the language hierarchy:
 * verified Latin Spanish audio, full Latin American Spanish subtitles, complete
 * Spanish subtitles, descriptive Spanish captions, then the best remaining
 * playable source. Within each tier, prefer greater resolution and bitrate.
 */
export function selectFeaturedFilmByLanguageAndQuality<T extends FeaturedFilmCandidate>(
  films: readonly T[],
): T | null {
  if (films.length === 0) return null;

  const latinAudio = byMediaQuality(films.filter((film) => hasLatinSpanishAudio(film)));
  const latinSubtitles = byMediaQuality(films.filter((film) =>
    getSpanishSubtitleDisplayLabel(film.subtitleTracks) === "SUBTÍTULOS LATINOAMERICANOS"
  ));
  const spanishSubtitles = byMediaQuality(films.filter((film) =>
    getSpanishSubtitleDisplayLabel(film.subtitleTracks) === "SUBTÍTULOS EN ESPAÑOL"
  ));
  const descriptiveSubtitles = byMediaQuality(films.filter((film) =>
    getSpanishSubtitleDisplayLabel(film.subtitleTracks) === "SUBTÍTULOS DESCRIPTIVOS EN ESPAÑOL"
  ));

  return latinAudio[0]
    || latinSubtitles[0]
    || spanishSubtitles[0]
    || descriptiveSubtitles[0]
    || byMediaQuality(films)[0]
    || null;
}
