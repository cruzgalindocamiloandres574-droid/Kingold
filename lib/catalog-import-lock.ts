export const CATALOG_IMPORT_LOCK_LEASE_MS = 90_000;

/**
 * The existing catalog_import_state.updated_at field doubles as a short lease:
 * values in the future represent an active claim. Successful and failed
 * requests release the lease by restoring a current timestamp. If a function
 * is terminated abruptly, the future timestamp expires after the lease.
 */
export function createCatalogImportLockUntil(now = Date.now()): string {
  return new Date(now + CATALOG_IMPORT_LOCK_LEASE_MS).toISOString();
}

export function isCatalogImportLockActive(value: unknown, now = Date.now()): boolean {
  if (typeof value !== "string" || !value.trim()) return false;
  const timestamp = Date.parse(value);
  return Number.isFinite(timestamp) && timestamp > now;
}
