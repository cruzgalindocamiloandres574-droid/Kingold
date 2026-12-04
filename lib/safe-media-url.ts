const VIDEO_EXTENSIONS = /\.(?:mp4|webm)$/i;
const AUDIO_EXTENSIONS = /\.(?:mp3|m4a|m4b|ogg|opus|wav)$/i;

function getSecureMediaUrl(value: unknown, extensions: RegExp): string | undefined {
  if (typeof value !== "string") return undefined;
  const candidate = value.trim();
  if (!candidate || candidate.length > 4096) return undefined;

  try {
    const url = new URL(candidate);
    if (
      url.protocol !== "https:"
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
