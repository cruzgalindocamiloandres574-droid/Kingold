export type CommonsImage = {
  url: string;
  license: string;
  credit: string;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function cleanText(value: unknown): string {
  if (typeof value !== "string") return "";
  return value
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 500);
}

function isReusableLicense(label: string): boolean {
  const normalized = label.toLowerCase().replace(/\s+/g, " ").trim();
  return /\b(cc0|public domain|dominio público|cc by(?:-sa)? 1\.[0-9]|cc by(?:-sa)? 2\.[0-9]|cc by(?:-sa)? 3\.[0-9]|cc by(?:-sa)? 4\.[0-9])\b/.test(normalized);
}

function getTrustedThumbnailUrl(value: unknown): string | undefined {
  if (typeof value !== "string" || value.length > 4096) return undefined;
  try {
    const url = new URL(value);
    if (
      url.protocol !== "https:"
      || url.hostname !== "upload.wikimedia.org"
      || url.username
      || url.password
      || url.port
      || url.hash
      || !url.pathname.startsWith("/wikipedia/")
    ) {
      return undefined;
    }
    return url.toString();
  } catch {
    return undefined;
  }
}

/**
 * Wikimedia Commons is an optional poster source. Treat malformed or
 * unexpected provider payloads as "no image", never as a failed catalog
 * metadata import. Only accept a recognized reusable license and a thumbnail
 * hosted by Wikimedia's image delivery domain.
 */
export function parseCommonsImageResponse(payload: unknown): Map<string, CommonsImage> {
  const result = new Map<string, CommonsImage>();
  if (!isRecord(payload) || !isRecord(payload.query) || !Array.isArray(payload.query.pages)) {
    return result;
  }

  for (const candidate of payload.query.pages) {
    if (!isRecord(candidate)) continue;
    const title = cleanText(candidate.title);
    if (!/^File:/i.test(title) || !Array.isArray(candidate.imageinfo)) continue;

    const info = candidate.imageinfo[0];
    if (!isRecord(info) || !isRecord(info.extmetadata)) continue;

    const meta = info.extmetadata;
    const license = cleanText(isRecord(meta.LicenseShortName) ? meta.LicenseShortName.value : "");
    if (!license || !isReusableLicense(license)) continue;

    const url = getTrustedThumbnailUrl(info.thumburl);
    if (!url) continue;

    const attribution = cleanText(isRecord(meta.Attribution) ? meta.Attribution.value : "");
    const artist = cleanText(isRecord(meta.Artist) ? meta.Artist.value : "");
    const declaredCredit = cleanText(isRecord(meta.Credit) ? meta.Credit.value : "");
    const credit = attribution || [artist, declaredCredit].filter(Boolean).join(" · ") || title;
    result.set(title, { url, license, credit });
  }

  return result;
}
