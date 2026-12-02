export const LIBRIVOX_IMPORT_BATCH_SIZE = 100;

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

export function formatLibriVoxHttpError(status: number, responseText: string): string {
  const detail = responseText
    .replace(/[\u0000-\u001f\u007f]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 240);

  return "LibriVox API status " + status + (detail ? " · " + detail : "");
}
