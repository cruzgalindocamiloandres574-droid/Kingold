import { getSafeExternalEmbedUrl } from "./safe-external-embed.ts";
import { getSafeAudioUrl, getSafeVideoUrl } from "./safe-media-url.ts";

type PremiumMediaCandidate = {
  video_url?: unknown;
  fallback_video_url?: unknown;
  audio_url?: unknown;
  audio_tracks?: unknown;
  content_metadata?: unknown;
};

/** True only when a Premium record has at least one media source accepted by the player. */
export function hasSafePremiumPlayback(candidate: PremiumMediaCandidate): boolean {
  if (
    getSafeVideoUrl(candidate.video_url)
    || getSafeVideoUrl(candidate.fallback_video_url)
    || getSafeAudioUrl(candidate.audio_url)
  ) {
    return true;
  }

  if (Array.isArray(candidate.audio_tracks) && candidate.audio_tracks.some((track) => {
    if (!track || typeof track !== "object" || Array.isArray(track)) return false;
    return getSafeAudioUrl((track as Record<string, unknown>).url);
  })) {
    return true;
  }

  const metadata = candidate.content_metadata;
  if (!metadata || typeof metadata !== "object" || Array.isArray(metadata)) return false;
  return Boolean(getSafeExternalEmbedUrl((metadata as Record<string, unknown>).external_embed_url));
}
