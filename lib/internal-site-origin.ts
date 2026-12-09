const HOSTNAME_PATTERN = /^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)(?:\.(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?))*$/i;

/**
 * Resolve the deployment origin used for server-to-server calls.
 * Prefer Vercel's trusted deployment hostname; never derive a credentialed
 * internal request target from an incoming browser request URL or Host header.
 */
export function getTrustedInternalSiteOrigin(
  vercelUrl: string | undefined,
  siteUrl: string | undefined,
): string | null {
  const deploymentHost = vercelUrl?.trim() || "";
  if (deploymentHost) {
    if (/[\\/?#@]/.test(deploymentHost)) return null;

    try {
      const parsed = new URL(`https://${deploymentHost}`);
      if (
        parsed.protocol !== "https:"
        || parsed.username
        || parsed.password
        || parsed.port
        || parsed.pathname !== "/"
        || parsed.search
        || parsed.hash
        || parsed.hostname.toLowerCase() !== deploymentHost.toLowerCase()
        || !HOSTNAME_PATTERN.test(parsed.hostname)
      ) {
        return null;
      }
      return parsed.origin;
    } catch {
      return null;
    }
  }

  const configuredSiteUrl = siteUrl?.trim() || "";
  if (!configuredSiteUrl) return null;

  try {
    const parsed = new URL(configuredSiteUrl);
    if (
      parsed.username
      || parsed.password
      || parsed.pathname !== "/"
      || parsed.search
      || parsed.hash
      || !HOSTNAME_PATTERN.test(parsed.hostname)
    ) {
      return null;
    }

    if (parsed.protocol === "https:") return parsed.origin;

    // Permit plain HTTP only for local development, never a remote host.
    if (
      parsed.protocol === "http:"
      && ["localhost", "127.0.0.1"].includes(parsed.hostname)
    ) {
      return parsed.origin;
    }
    return null;
  } catch {
    return null;
  }
}
