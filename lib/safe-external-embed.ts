const YOUTUBE_EMBED_PATH = /^\/embed\/[A-Za-z0-9_-]{6,20}$/;
const VIMEO_EMBED_PATH = /^\/video\/[0-9]{6,20}$/;
const ARCHIVE_EMBED_PATH = /^\/embed\/[A-Za-z0-9][A-Za-z0-9._-]{0,150}$/;
const PEERTUBE_EMBED_PATH = /^\/videos\/embed\/[A-Za-z0-9_-]{6,64}$/;

/**
 * Only render embeds from the providers already reviewed in the NOIR VAULT
 * catalogue. A generic HTTPS URL is not sufficient to grant iframe privileges.
 */
export function getSafeExternalEmbedUrl(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const candidate = value.trim();
  if (!candidate || candidate.length > 2048) return undefined;

  let url: URL;
  try {
    url = new URL(candidate);
  } catch {
    return undefined;
  }

  if (
    url.protocol !== "https:"
    || url.username
    || url.password
    || url.port
    || url.hash
  ) {
    return undefined;
  }

  const host = url.hostname.toLowerCase();
  const validPath = (
    (host === "www.youtube-nocookie.com" && YOUTUBE_EMBED_PATH.test(url.pathname))
    || (host === "player.vimeo.com" && VIMEO_EMBED_PATH.test(url.pathname))
    || (host === "archive.org" && ARCHIVE_EMBED_PATH.test(url.pathname))
    || (host === "video.blender.org" && PEERTUBE_EMBED_PATH.test(url.pathname))
  );

  return validPath ? url.toString() : undefined;
}
