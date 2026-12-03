/**
 * The scheduled Vercel invocation is a read-shaped GET authenticated with the
 * private cron bearer token. Human-triggered synchronization mutates state and
 * must use POST with a verified administrator session.
 */
export function isCatalogSyncMethodAllowed(
  method: string,
  cronAuthorized: boolean,
  adminAuthorized: boolean,
): boolean {
  if (cronAuthorized) return method === "GET";
  return adminAuthorized && method === "POST";
}
