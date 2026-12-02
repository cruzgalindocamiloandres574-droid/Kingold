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
