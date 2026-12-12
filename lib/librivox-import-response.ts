export const LIBRIVOX_IMPORT_BATCH_SIZE = 100;
// LibriVox metadata remains pending until local rights review is complete.
export const LIBRIVOX_PENDING_CATALOG_STATUS = "soon" as const;
export const LIBRIVOX_PENDING_CATALOG_AVAILABILITY = "source_pending" as const;

export type LibriVoxBook = Record<string, unknown>;

export type LibriVoxImportPage = {
  books: LibriVoxBook[];
  fetchedCount: number;
  skippedInvalidCount: number;
};

export function parseLibriVoxBooks(responseText: string): LibriVoxImportPage {
  let payload: unknown;
  try {
    payload = JSON.parse(responseText);
  } catch {
    throw new Error("LibriVox API devolvió una respuesta JSON no válida.");
  }

  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    throw new Error("LibriVox API devolvió una estructura de respuesta inesperada.");
  }

  const books = (payload as { books?: unknown }).books;
  if (!Array.isArray(books)) {
    // A missing/invalid list must not be mistaken for an empty final page:
    // that would mark the import as completed and lose the cursor.
    throw new Error("LibriVox API no devolvió una lista válida de audiolibros.");
  }

  const validBooks: LibriVoxBook[] = [];
  let skippedInvalidCount = 0;
  for (const book of books) {
    if (!book || typeof book !== "object" || Array.isArray(book)) {
      skippedInvalidCount += 1;
      continue;
    }
    validBooks.push(book as LibriVoxBook);
  }

  // Keep the raw page length separately from the valid records. The provider's
  // offset is based on fetched entries, including malformed ones, so the sync
  // can skip isolated bad records without retrying the same page forever.
  return {
    books: validBooks,
    fetchedCount: books.length,
    skippedInvalidCount,
  };
}

export type LibriVoxOffsetOverrideResult =
  | { ok: true; offset: number | null }
  | { ok: false; reason: "admin-post-required" | "invalid-offset" };

export function parseLibriVoxOffsetOverride(
  rawOffset: string | null,
  isAuthorizedAdminPost: boolean,
): LibriVoxOffsetOverrideResult {
  if (rawOffset === null) {
    return { ok: true, offset: null };
  }
  if (!isAuthorizedAdminPost) {
    return { ok: false, reason: "admin-post-required" };
  }
  if (!/^(0|[1-9][0-9]*)$/.test(rawOffset)) {
    return { ok: false, reason: "invalid-offset" };
  }

  const offset = Number(rawOffset);
  if (!Number.isSafeInteger(offset)) {
    return { ok: false, reason: "invalid-offset" };
  }

  return { ok: true, offset };
}

export function isCurrentLibriVoxCheckpoint(
  currentOffset: number,
  completed: boolean,
  expectedOffset: number,
): boolean {
  return (
    !completed &&
    Number.isSafeInteger(currentOffset) &&
    currentOffset >= 0 &&
    Number.isSafeInteger(expectedOffset) &&
    expectedOffset >= 0 &&
    currentOffset === expectedOffset
  );
}

export function isValidLibriVoxRecoveryTarget(
  targetOffset: number,
  expectedOffset: number,
): boolean {
  return (
    Number.isSafeInteger(targetOffset) &&
    targetOffset >= 0 &&
    Number.isSafeInteger(expectedOffset) &&
    expectedOffset >= 0 &&
    targetOffset > expectedOffset &&
    targetOffset - expectedOffset <= LIBRIVOX_IMPORT_BATCH_SIZE
  );
}

export function assertLibriVoxPageHasImportableEntries(
  fetchedCount: number,
  importableCount: number,
): void {
  // Never commit a non-empty provider page when every record was rejected or
  // filtered out. Keeping the cursor unchanged allows an authorized retry to
  // process the same offset if LibriVox corrects the response.
  if (fetchedCount > 0 && importableCount === 0) {
    throw new Error(
      "LibriVox devolvió una página no vacía sin audiolibros importables; se conserva el cursor para reintentar."
    );
  }
}

export function parseLibriVoxRetryAfter(value: string | null, now = Date.now()): number {
  if (typeof value !== "string" || !value.trim()) return 5;
  const raw = value.trim();
  const seconds = Number(raw);
  const requested = Number.isFinite(seconds)
    ? Math.max(0, Math.ceil(seconds))
    : (() => {
        const timestamp = Date.parse(raw);
        return Number.isFinite(timestamp)
          ? Math.max(0, Math.ceil((timestamp - now) / 1000))
          : 5;
      })();
  // Avoid unbounded server sleeps. Longer requests are returned to the admin
  // client as a retry-after hint while the catalog cursor remains unchanged.
  return Math.min(3600, requested);
}

export function formatLibriVoxHttpError(status: number, responseText: string): string {
  const detail = responseText
    .replace(/[\u0000-\u001f\u007f]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 240);

  return "LibriVox API status " + status + (detail ? " · " + detail : "");
}
