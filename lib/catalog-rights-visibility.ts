import { hasSafePublicHttpsEvidenceUrls } from "./safe-rights-evidence-url.ts";

export type CatalogRightsMetadata = Record<string, unknown> | null | undefined;

function normalizedMetadata(metadata: CatalogRightsMetadata): Record<string, unknown> | null {
  return metadata && typeof metadata === "object" && !Array.isArray(metadata)
    ? metadata
    : null;
}

export function hasUnresolvedRightsReview(metadata: CatalogRightsMetadata): boolean {
  const values = normalizedMetadata(metadata);
  if (!values) return false;

  return ["rights_review_note", "commercial_reuse_review_note"].some((key) => {
    const value = values[key];
    return value !== null && value !== undefined && String(value).trim().length > 0;
  });
}

function hasHttpsRightsEvidence(metadata: Record<string, unknown>): boolean {
  return hasSafePublicHttpsEvidenceUrls([
    metadata.license_url,
    metadata.rights_evidence_url,
    metadata.source_page_url,
  ]);
}

/**
 * A media file is visible to non-admin viewers only when the record contains
 * affirmative commercial-use permission, a specific rights basis, a license
 * basis, HTTPS evidence, and no unresolved review notes. This mirrors the
 * restrictive database policy as a second, application-layer safeguard.
 */
export function hasVerifiedCommercialReuseRights(metadata: CatalogRightsMetadata): boolean {
  const values = normalizedMetadata(metadata);
  if (!values) return false;

  const permission = values.commercial_reuse_permitted === true
    || values.commercial_reuse_permitted === "true";
  const reuseBasis = typeof values.commercial_reuse_basis === "string"
    && values.commercial_reuse_basis.trim().length > 0;
  const licenseBasis = typeof values.license_basis === "string"
    && values.license_basis.trim().length > 0;

  return permission
    && reuseBasis
    && licenseBasis
    && hasHttpsRightsEvidence(values)
    && !hasUnresolvedRightsReview(values);
}

export function shouldHidePlayableMediaForNonAdmin(input: {
  metadata: CatalogRightsMetadata;
  hasPlayableMedia: boolean;
  isAdmin: boolean;
}): boolean {
  return !input.isAdmin
    && input.hasPlayableMedia
    && !hasVerifiedCommercialReuseRights(input.metadata);
}
