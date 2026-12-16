/**
 * Keep confirmation and recovery links on the stable URL configured for this
 * deployment when available. Branch-scoped NEXT_PUBLIC_SITE_URL values keep
 * preview links away from one-off Vercel deployment URLs that Auth may reject.
 * Fall back to the current origin for local development or unset environments.
 */
export function buildAuthCallbackUrl(
  currentOrigin: string,
  nextPath: string,
  configuredSiteUrl?: string,
): string {
  const origin = new URL(configuredSiteUrl?.trim() || currentOrigin);
  if (
    origin.username
    || origin.password
    || (origin.protocol !== "https:" && !(
      origin.protocol === "http:"
      && ["localhost", "127.0.0.1", "[::1]"].includes(origin.hostname)
    ))
  ) {
    throw new Error("Unsupported authentication callback origin.");
  }

  if (!nextPath.startsWith("/") || nextPath.startsWith("//")) {
    throw new Error("Authentication redirect must be a local path.");
  }
  const destination = new URL(nextPath, origin.origin);
  if (destination.origin !== origin.origin) {
    throw new Error("Authentication redirect must stay on the current origin.");
  }

  const callback = new URL("/auth/confirm", origin.origin);
  callback.searchParams.set("next", destination.pathname + destination.search + destination.hash);
  return callback.toString();
}
