import { isSafePublicHttpsEvidenceUrl } from "./safe-rights-evidence-url.ts";

const VIDEO_EXTENSIONS = /\.(?:mp4|webm|mov)$/i;
const AUDIO_EXTENSIONS = /\.(?:mp3|m4a|m4b|ogg|opus|wav)$/i;

function getSecureMediaUrl(value: unknown, extensions: RegExp): string | undefined {
  if (typeof value !== "string") return undefined;
  const candidate = value.trim();
  if (!candidate || candidate.length > 4096) return undefined;

  try {
    const url = new URL(candidate);
    if (
      !isSafePublicHttpsEvidenceUrl(candidate)
      || url.protocol !== "https:"
      || url.username
      || url.password
      || url.port
      || url.hash
      || !extensions.test(url.pathname)
    ) {
      return undefined;
    }
    return url.toString();
  } catch {
    return undefined;
  }
}

/** A direct video file that the current HTML5 player can identify by URL. */
export function getSafeVideoUrl(value: unknown): string | undefined {
  return getSecureMediaUrl(value, VIDEO_EXTENSIONS);
}

/** A direct audio file that the current HTML5 audio player can identify. */
export function getSafeAudioUrl(value: unknown): string | undefined {
  return getSecureMediaUrl(value, AUDIO_EXTENSIONS);
}


/** Return a validated direct-audio URL from one untrusted track object. */
export function getSafeAudioTrackUrl(track: unknown): string | undefined {
  if (!track || typeof track !== "object" || !("url" in track)) return undefined;
  return getSafeAudioUrl((track as { url: unknown }).url);
}

/** True when any entry in an untrusted audio_tracks value is playable. */
export function hasSafeAudioTrack(tracks: unknown): boolean {
  return Array.isArray(tracks) && tracks.some((track) => Boolean(getSafeAudioTrackUrl(track)));
}


const AUDIO_LANGUAGE_TAG = /^[a-z]{2,3}(?:-[a-z0-9]{2,8})*$/i;
const MAX_AUDIO_TRACKS = 120;
const MAX_AUDIO_LANGUAGES = 24;

export type SafeAudioTrack = {
  label: string;
  language: string;
  url: string;
  verified?: boolean;
};

/** Normalize untrusted audio-track metadata before it reaches player controls. */
export function normalizeSafeAudioTracks(value: unknown): SafeAudioTrack[] {
  if (!Array.isArray(value)) return [];

  const tracks: SafeAudioTrack[] = [];
  const seenUrls = new Set<string>();

  for (const candidate of value) {
    if (!candidate || typeof candidate !== "object" || Array.isArray(candidate)) continue;
    const track = candidate as Record<string, unknown>;
    const url = getSafeAudioUrl(track.url);
    if (!url || seenUrls.has(url)) continue;

    const rawLabel = typeof track.label === "string" ? track.label.trim() : "";
    const label = rawLabel && rawLabel.length <= 120 ? rawLabel : "Pista de audio";
    const rawLanguage = typeof track.language === "string" ? track.language.trim() : "";
    const language = rawLanguage && rawLanguage.length <= 35 && AUDIO_LANGUAGE_TAG.test(rawLanguage)
      ? rawLanguage
      : "und";

    seenUrls.add(url);
    tracks.push({
      label,
      language,
      url,
      ...(track.verified === true ? { verified: true } : {}),
    });

    if (tracks.length >= MAX_AUDIO_TRACKS) break;
  }

  return tracks;
}

/** Keep catalogue language badges to a bounded, validated set of language tags. */
export function normalizeSafeAudioLanguages(value: unknown): string[] {
  if (!Array.isArray(value)) return [];

  const languages: string[] = [];
  const seen = new Set<string>();

  for (const candidate of value) {
    if (typeof candidate !== "string") continue;
    const language = candidate.trim();
    const normalized = language.toLowerCase();
    if (
      !language
      || language.length > 35
      || !AUDIO_LANGUAGE_TAG.test(language)
      || seen.has(normalized)
    ) {
      continue;
    }

    seen.add(normalized);
    languages.push(language);
    if (languages.length >= MAX_AUDIO_LANGUAGES) break;
  }

  return languages;
}


const LATIN_SPANISH_LANGUAGE = /^es-(?:419|MX|CO|AR|CL|PE|VE|EC|BO|PY|UY|CR|GT|HN|SV|NI|PA|CU|DO|PR)$/i;

/** True only for an explicit Latin-American Spanish BCP-47 language tag. */
export function isLatinSpanishLanguage(value: unknown): boolean {
  return typeof value === "string" && LATIN_SPANISH_LANGUAGE.test(value.trim());
}

/** A verified Latin-Spanish track must be a playable direct-audio file and explicitly verified. */
export function hasVerifiedLatinSpanishTrack(value: unknown): boolean {
  if (!Array.isArray(value)) return false;
  return value.some((candidate) => {
    if (!candidate || typeof candidate !== "object" || Array.isArray(candidate)) return false;
    const track = candidate as Record<string, unknown>;
    return track.verified === true && isLatinSpanishLanguage(track.language) && Boolean(getSafeAudioUrl(track.url));
  });
}

/** Provider language metadata is a claim, not proof that a playable track is present. */
export function hasProviderDeclaredLatinSpanish(value: unknown): boolean {
  return Array.isArray(value) && value.some(isLatinSpanishLanguage);
}
