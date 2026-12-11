/**
 * Build a deliberately small WDQS query for the film metadata importer.
 *
 * Spanish labels only keep the result shape aligned with NOIR VAULT's
 * Spanish-first catalogue and avoid the expensive anti-join used to select
 * English labels only when a Spanish label does not exist.
 */
export function buildWikidataFilmsQuery(offset: number, batchSize = 20): string {
  if (!Number.isSafeInteger(offset) || offset < 0) {
    throw new RangeError("Wikidata offset must be a safe non-negative integer.");
  }
  if (!Number.isSafeInteger(batchSize) || batchSize < 1 || batchSize > 100) {
    throw new RangeError("Wikidata batch size must be an integer from 1 to 100.");
  }

  return `
    SELECT ?film ?filmLabel
    WHERE {
      ?film wdt:P31 wd:Q11424.
      ?film rdfs:label ?filmLabel.
      FILTER(LANG(?filmLabel) = "es")
    }
    ORDER BY ?film
    LIMIT ${batchSize} OFFSET ${offset}
  `;
}
