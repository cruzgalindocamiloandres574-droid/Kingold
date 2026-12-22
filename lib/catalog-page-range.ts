type PostgrestRangeError = {
  code?: unknown;
  details?: unknown;
};

/**
 * PostgREST returns PGRST103 when a requested offset is beyond the number
 * of rows that match the current filters. This is a normal exhausted page,
 * not a catalogue failure. Keep the check deliberately narrow so malformed
 * ranges and unrelated database errors are not hidden.
 */
export function isCatalogRangeExhaustedError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;

  const record = error as PostgrestRangeError;
  if (record.code !== "PGRST103" || typeof record.details !== "string") {
    return false;
  }

  const match = /^An offset of (\d+) was requested, but there are only (\d+) rows?\.?$/i
    .exec(record.details.trim());
  if (!match) return false;

  const requestedOffset = Number(match[1]);
  const availableRows = Number(match[2]);
  return Number.isSafeInteger(requestedOffset)
    && Number.isSafeInteger(availableRows)
    && requestedOffset >= availableRows;
}
