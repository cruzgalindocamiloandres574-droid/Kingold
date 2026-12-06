import { getSafeExternalEmbedUrl } from "./safe-external-embed.ts";
import { getSafeAudioUrl, getSafeVideoUrl, hasSafeAudioTrack } from "./safe-media-url.ts";
import { hasSafePremiumPlayback } from "./premium-playback-readiness.ts";

export type AdminPremiumCandidate = {
  published: boolean;
  status: string;
  content_metadata: Record<string, unknown> | null;
  video_url: string | null;
  fallback_video_url: string | null;
  audio_url: string | null;
  audio_tracks: unknown;
};

function isHttpsEvidenceUrl(value: unknown): boolean {
  if (typeof value !== "string" || !value.trim()) return false;
  try {
    const url = new URL(value.trim());
    const hostname = url.hostname.toLowerCase().replace(/\.$/, "");
    const isIpLiteral = /^\d{1,3}(?:\.\d{1,3}){3}$/.test(hostname)
      || hostname.startsWith("[");
    const isLocalHost = hostname === "localhost"
      || hostname.endsWith(".localhost")
      || hostname.endsWith(".local")
      || hostname.endsWith(".internal");
    const labels = hostname.split(".");
    const isPublicDnsHost = hostname.length <= 253
      && labels.length >= 2
      && labels.every((label) => label.length <= 63
        && /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/.test(label));

    return url.protocol === "https:"
      && !url.username
      && !url.password
      && !url.port
      && !isIpLiteral
      && !isLocalHost
      && isPublicDnsHost;
  } catch {
    return false;
  }
}

/** Shared admin gate: Premium requires a published, playable title and complete rights evidence. */
export function canMarkAdminContentPremium(movie: AdminPremiumCandidate): boolean {
  const metadata = movie.content_metadata ?? {};
  const permission = metadata.commercial_reuse_permitted === true
    || metadata.commercial_reuse_permitted === "true";
  const rightsBasis = typeof metadata.commercial_reuse_basis === "string"
    && metadata.commercial_reuse_basis.trim().length > 0;
  const licenseBasis = typeof metadata.license_basis === "string"
    && metadata.license_basis.trim().length > 0;
  const evidenceUrls = [metadata.license_url, metadata.rights_evidence_url, metadata.source_page_url];
  const providedEvidenceUrls = evidenceUrls.filter((value) =>
    typeof value === "string" ? value.trim().length > 0 : value !== null && value !== undefined,
  );
  const evidenceIsSafe = providedEvidenceUrls.length > 0
    && providedEvidenceUrls.every(isHttpsEvidenceUrl);
  const mediaSource = Boolean(
    getSafeVideoUrl(movie.video_url)
    || getSafeVideoUrl(movie.fallback_video_url)
    || getSafeAudioUrl(movie.audio_url)
    || getSafeExternalEmbedUrl(metadata.external_embed_url)
    || hasSafeAudioTrack(movie.audio_tracks),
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
