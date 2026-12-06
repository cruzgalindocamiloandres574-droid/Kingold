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


/**
 * Manual administrator requests use the verified user's JWT and the table's
 * RLS policies. Scheduled cron requests remain on the private service role.
 */
export function usesAdminSessionForManualCatalogSync(
  method: string,
  cronAuthorized: boolean,
  adminAuthorized: boolean,
): boolean {
  return !cronAuthorized && adminAuthorized && method === "POST";
}
