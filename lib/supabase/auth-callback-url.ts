/**
 * Build auth callback URLs from the origin the user is actually visiting.
 * Preview deployments must not inherit NEXT_PUBLIC_SITE_URL from Production:
 * that can send confirmation and recovery emails to an older production build.
 */
export function buildAuthCallbackUrl(currentOrigin: string, nextPath: string): string {
  const origin = new URL(currentOrigin);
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
