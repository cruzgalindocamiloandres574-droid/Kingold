export type SafeSubtitleTrack = {
  label: string;
  language: string;
  src: string;
  isDefault?: boolean;
  verified?: true;
};

const INTERNAL_SUBTITLE_PATH = /^\/api\/subtitles\/[a-z0-9](?:[a-z0-9-]{0,62}[a-z0-9])?$/i;
const LANGUAGE_TAG = /^[a-z]{2,3}(?:-[a-z0-9]{2,8})*$/i;

/**
 * Accept only same-origin subtitle adapter routes. Direct URLs from catalogue
 * rows would make every viewer's browser fetch arbitrary third-party resources.
 * Add a reviewed server-side adapter before introducing another subtitle host.
 */
export function normalizeSafeSubtitleTracks(value: unknown): SafeSubtitleTrack[] {
  if (!Array.isArray(value)) return [];

  const tracks: SafeSubtitleTrack[] = [];
  const seenSources = new Set<string>();

  for (const candidate of value) {
    if (!candidate || typeof candidate !== "object" || Array.isArray(candidate)) continue;
    const track = candidate as Record<string, unknown>;
    if (typeof track.src !== "string") continue;

    const src = track.src.trim();
    if (
      src.length > 128
      || !INTERNAL_SUBTITLE_PATH.test(src)
      || seenSources.has(src)
    ) {
      continue;
    }

    const rawLabel = typeof track.label === "string" ? track.label.trim() : "";
    const label = rawLabel && rawLabel.length <= 120 ? rawLabel : "Subtítulos";
    const rawLanguage = typeof track.language === "string" ? track.language.trim() : "";
    const language = rawLanguage && rawLanguage.length <= 35 && LANGUAGE_TAG.test(rawLanguage)
      ? rawLanguage
      : "und";

    seenSources.add(src);
    tracks.push({
      label,
      language,
      src,
      ...(track.isDefault === true ? { isDefault: true } : {}),
      ...(track.verified === true ? { verified: true } : {}),
    });

    if (tracks.length >= 12) break;
  }

  return tracks;
}
