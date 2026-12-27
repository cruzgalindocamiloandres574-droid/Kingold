import { getSafeExternalEmbedUrl } from "./safe-external-embed.ts";
import { getSafeAudioUrl, getSafeVideoUrl } from "./safe-media-url.ts";
import { hasSafePublicHttpsEvidenceUrls } from "./safe-rights-evidence-url.ts";
import { parseNoirStorageReference } from "./supabase/noir-media-signing.ts";

type PremiumMediaCandidate = {
  video_url?: unknown;
  fallback_video_url?: unknown;
  audio_url?: unknown;
  audio_tracks?: unknown;
  content_metadata?: unknown;
};

function getMetadata(candidate: PremiumMediaCandidate): Record<string, unknown> | null {
  const metadata = candidate.content_metadata;
  if (!metadata || typeof metadata !== "object" || Array.isArray(metadata)) return null;
  return metadata as Record<string, unknown>;
}

function hasVerifiedCommercialRights(metadata: Record<string, unknown> | null): boolean {
  if (!metadata) return false;

  const permission = metadata.commercial_reuse_permitted === true
    || metadata.commercial_reuse_permitted === "true";
  const commercialBasis = typeof metadata.commercial_reuse_basis === "string"
    && metadata.commercial_reuse_basis.trim().length > 0;
  const licenseBasis = typeof metadata.license_basis === "string"
    && metadata.license_basis.trim().length > 0;
  const evidenceIsSafe = hasSafePublicHttpsEvidenceUrls([
    metadata.license_url,
    metadata.rights_evidence_url,
    metadata.source_page_url,
  ]);

  return permission && commercialBasis && licenseBasis && evidenceIsSafe;
}

function hasUnresolvedRightsReview(metadata: Record<string, unknown> | null): boolean {
  if (!metadata) return true;
  return ["rights_review_note", "commercial_reuse_review_note"].some((key) => {
    const note = metadata[key];
    if (note == null) return false;
    return typeof note !== "string" || note.trim().length > 0;
  });
}

/**
 * True only when commercial permission, license evidence, and a safe player
 * source are all present. Keep this gate self-contained so a future caller
 * cannot accidentally treat a playable URL as proof of commercial rights.
 */
export function hasSafePremiumPlayback(candidate: PremiumMediaCandidate): boolean {
  const metadata = getMetadata(candidate);
  if (!metadata) return false;
  if (!hasVerifiedCommercialRights(metadata) || hasUnresolvedRightsReview(metadata)) return false;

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

  return Boolean(
    getSafeExternalEmbedUrl(metadata.external_embed_url)
      || parseNoirStorageReference(metadata),
  );
}
