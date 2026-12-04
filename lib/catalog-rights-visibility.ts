export type CatalogRightsMetadata = Record<string, unknown> | null | undefined;

export function hasUnresolvedRightsReview(metadata: CatalogRightsMetadata): boolean {
  if (!metadata || typeof metadata !== "object" || Array.isArray(metadata)) return false;

  return ["rights_review_note", "commercial_reuse_review_note"].some((key) => {
    const value = metadata[key];
    return typeof value === "string" && value.trim().length > 0;
  });
}

export function shouldHidePlayableMediaForNonAdmin(input: {
  metadata: CatalogRightsMetadata;
  hasPlayableMedia: boolean;
  isAdmin: boolean;
}): boolean {
  return !input.isAdmin
    && input.hasPlayableMedia
    && hasUnresolvedRightsReview(input.metadata);
}
