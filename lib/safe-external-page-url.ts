import { isSafePublicHttpsEvidenceUrl } from "./safe-rights-evidence-url.ts";

/**
 * Validate outbound catalogue links before rendering them as clickable URLs.
 * These are navigation-only links, never fetch targets or iframe sources.
 */
export function getSafeExternalPageUrl(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const candidate = value.trim();
  if (!candidate || candidate.length > 2048 || /[\u0000-\u001f\u007f]/.test(candidate)) {
    return undefined;
  }

  try {
    const url = new URL(candidate);
    if (
      !isSafePublicHttpsEvidenceUrl(candidate)
      || url.protocol !== "https:"
      || !url.hostname
      || url.username
      || url.password
      || url.port
    ) {
      return undefined;
    }
    return url.toString();
  } catch {
    return undefined;
  }
}


/** Prefer the record's canonical source page, then fall back to a URL-shaped provider field. */
export function getCatalogSourcePageUrl(
  metadataSourcePage: unknown,
  catalogSource: unknown,
): string | undefined {
  return getSafeExternalPageUrl(metadataSourcePage)
    ?? getSafeExternalPageUrl(catalogSource);
}
