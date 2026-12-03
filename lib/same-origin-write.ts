/**
 * Reject cross-site browser writes that rely on ambient session cookies.
 * The expected URL should be the public origin that received the request.
 */
export function isSameOriginWrite(originHeader: string | null, requestUrl: string): boolean {
  if (!originHeader || originHeader === "null") return false;
  try {
    const expected = new URL(requestUrl);
    const supplied = new URL(originHeader);
    return (expected.protocol === "https:" || expected.protocol === "http:")
      && originHeader === supplied.origin
      && supplied.origin === expected.origin
      && supplied.username === ""
      && supplied.password === "";
  } catch {
    return false;
  }
}
