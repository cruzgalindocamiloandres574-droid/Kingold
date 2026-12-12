import { getSafeExternalEmbedUrl } from "./safe-external-embed.ts";
import { getSafeAudioUrl, getSafeVideoUrl } from "./safe-media-url.ts";
import { parseNoirStorageReference } from "./supabase/noir-media-signing.ts";

type PremiumMediaCandidate = {
  video_url?: unknown;
  fallback_video_url?: unknown;
  audio_url?: unknown;
  audio_tracks?: unknown;
  content_metadata?: unknown;
};

function hasUnresolvedRightsReview(candidate: PremiumMediaCandidate): boolean {
  const metadata = candidate.content_metadata;
  if (!metadata || typeof metadata !== "object" || Array.isArray(metadata)) return false;
  const record = metadata as Record<string, unknown>;
  return ["rights_review_note", "commercial_reuse_review_note"].some((key) => {
    const note = record[key];
    if (note == null) return false;
    return typeof note !== "string" || note.trim().length > 0;
  });
}

/** True only when rights review is resolved and a media source is accepted by the player. */
export function hasSafePremiumPlayback(candidate: PremiumMediaCandidate): boolean {
  // Checkout uses a service-role query that intentionally bypasses RLS.
  // Recheck review notes here so an unresolved media row can never open billing.
  if (hasUnresolvedRightsReview(candidate)) return false;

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
  return Boolean(
    getSafeExternalEmbedUrl((metadata as Record<string, unknown>).external_embed_url)
      || parseNoirStorageReference(metadata),
  );
}
