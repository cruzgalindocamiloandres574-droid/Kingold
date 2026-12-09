export const WIKIDATA_IMPORT_BATCH_SIZE = 20;

export type WikidataOffsetOverrideResult =
  | { ok: true; offset: number | null }
  | { ok: false; reason: "admin-post-required" | "invalid-offset" };

export function parseWikidataOffsetOverride(
  rawOffset: string | null,
  isAuthorizedAdminPost: boolean,
): WikidataOffsetOverrideResult {
  if (rawOffset === null) return { ok: true, offset: null };
  if (!isAuthorizedAdminPost) return { ok: false, reason: "admin-post-required" };
  if (!/^(0|[1-9][0-9]*)$/.test(rawOffset)) return { ok: false, reason: "invalid-offset" };

  const offset = Number(rawOffset);
  if (!Number.isSafeInteger(offset)) return { ok: false, reason: "invalid-offset" };
  return { ok: true, offset };
}

export function isValidWikidataRecoveryTarget(targetOffset: number, expectedOffset: number): boolean {
  return (
    Number.isSafeInteger(targetOffset)
    && targetOffset >= 0
    && Number.isSafeInteger(expectedOffset)
    && expectedOffset >= 0
    && targetOffset > expectedOffset
    && targetOffset - expectedOffset <= WIKIDATA_IMPORT_BATCH_SIZE
  );
}
