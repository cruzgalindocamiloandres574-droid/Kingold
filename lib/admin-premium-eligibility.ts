import { getSafeExternalEmbedUrl } from "./safe-external-embed.ts";
import { getSafeAudioUrl, getSafeVideoUrl, hasSafeAudioTrack } from "./safe-media-url.ts";
import { hasSafePremiumPlayback } from "./premium-playback-readiness.ts";
import { hasSafePublicHttpsEvidenceUrls } from "./safe-rights-evidence-url.ts";
import { parseNoirStorageReference } from "./supabase/noir-media-signing.ts";

export type AdminPremiumCandidate = {
  published: boolean;
  status: string;
  content_metadata: Record<string, unknown> | null;
  video_url: string | null;
  fallback_video_url: string | null;
  audio_url: string | null;
  audio_tracks: unknown;
};


/** Shared admin gate: Premium requires a published, playable title and complete rights evidence. */
export function canMarkAdminContentPremium(movie: AdminPremiumCandidate): boolean {
  const metadata = movie.content_metadata ?? {};
  const permission = metadata.commercial_reuse_permitted === true
    || metadata.commercial_reuse_permitted === "true";
  const rightsBasis = typeof metadata.commercial_reuse_basis === "string"
    && metadata.commercial_reuse_basis.trim().length > 0;
  const licenseBasis = typeof metadata.license_basis === "string"
    && metadata.license_basis.trim().length > 0;
  const evidenceIsSafe = hasSafePublicHttpsEvidenceUrls([
    metadata.license_url,
    metadata.rights_evidence_url,
    metadata.source_page_url,
  ]);
  const mediaSource = Boolean(
    getSafeVideoUrl(movie.video_url)
    || getSafeVideoUrl(movie.fallback_video_url)
    || getSafeAudioUrl(movie.audio_url)
    || getSafeExternalEmbedUrl(metadata.external_embed_url)
    || hasSafeAudioTrack(movie.audio_tracks)
    || Boolean(parseNoirStorageReference(metadata)),
  );

  return movie.published
    && movie.status === "available"
    && permission
    && rightsBasis
    && licenseBasis
    && evidenceIsSafe
    && mediaSource
    && hasSafePremiumPlayback(movie);
}
