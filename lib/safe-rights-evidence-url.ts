/** Validate a rights-evidence URL before it can authorize public playback or Premium. */
export function isSafePublicHttpsEvidenceUrl(value: unknown): boolean {
  if (typeof value !== "string" || !value.trim() || value.length > 4096) return false;

  try {
    const raw = value.trim();
    const authority = raw.match(/^https:\/\/([^/?#]+)/i)?.[1];
    if (!authority || authority.includes("@") || authority.includes(":")) return false;

    const url = new URL(raw);
    const hostname = url.hostname.toLowerCase();
    const isIpLiteral = /^\d{1,3}(?:\.\d{1,3}){3}$/.test(hostname)
      || hostname.startsWith("[")
      || /^[0-9.]+$/.test(hostname);
    const isLocalHost = hostname === "localhost"
      || hostname.endsWith(".localhost")
      || hostname.endsWith(".local")
      || hostname.endsWith(".internal");
    const labels = hostname.split(".");
    const isPublicDnsHost = hostname.length <= 253
      && labels.length >= 2
      && labels.every((label) => label.length > 0
        && label.length <= 63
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

/** Require at least one evidence URL, and reject every other populated unsafe URL. */
export function hasSafePublicHttpsEvidenceUrls(values: readonly unknown[]): boolean {
  const provided = values.filter((value) =>
    typeof value === "string" ? value.trim().length > 0 : value !== null && value !== undefined,
  );

  return provided.length > 0 && provided.every(isSafePublicHttpsEvidenceUrl);
}
