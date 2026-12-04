export type WikidataFilmBinding = {
  film: { value: string };
  filmLabel: { value: string };
  filmDescription?: { value: string };
  releaseDate?: { value: string };
  genres?: { value: string };
  imageSample?: { value: string };
};

export type WikidataImportPage = {
  bindings: WikidataFilmBinding[];
  fetchedCount: number;
  skippedInvalidCount: number;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function readRequiredBinding(value: unknown): { value: string } | null {
  if (!isRecord(value) || typeof value.value !== "string" || !value.value.trim()) {
    return null;
  }
  return { value: value.value };
}

function readOptionalBinding(value: unknown): { value: string } | undefined {
  if (!isRecord(value) || typeof value.value !== "string") return undefined;
  return { value: value.value };
}

/**
 * Validate the SPARQL response envelope before using its row count as an
 * import cursor. A proxy/error JSON object must never look like an empty
 * result page and accidentally complete the catalog import.
 */
export function parseWikidataBindings(payload: unknown): WikidataImportPage {
  if (!isRecord(payload) || !isRecord(payload.results) || !Array.isArray(payload.results.bindings)) {
    throw new Error("Wikidata devolvió una respuesta SPARQL sin results.bindings válido.");
  }

  const rawBindings = payload.results.bindings as unknown[];
  const bindings: WikidataFilmBinding[] = [];
  let skippedInvalidCount = 0;

  for (const candidate of rawBindings) {
    if (!isRecord(candidate)) {
      skippedInvalidCount += 1;
      continue;
    }

    const film = readRequiredBinding(candidate.film);
    const filmLabel = readRequiredBinding(candidate.filmLabel);
    if (
      !film
      || !filmLabel
      || !/^https?:\/\/www\.wikidata\.org\/entity\/Q[1-9][0-9]*$/i.test(film.value)
    ) {
      skippedInvalidCount += 1;
      continue;
    }

    bindings.push({
      film,
      filmLabel,
      filmDescription: readOptionalBinding(candidate.filmDescription),
      releaseDate: readOptionalBinding(candidate.releaseDate),
      genres: readOptionalBinding(candidate.genres),
      imageSample: readOptionalBinding(candidate.imageSample),
    });
  }

  return {
    bindings,
    fetchedCount: rawBindings.length,
    skippedInvalidCount,
  };
}
