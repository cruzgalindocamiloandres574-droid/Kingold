export type WikidataSection = "anime" | "manga";

const SECTION_CLASSES: Record<WikidataSection, string[]> = {
  anime: ["Q1107", "Q63952888", "Q20650540"],
  manga: ["Q8274", "Q21198342"],
};

export function buildWikidataSectionQuery(
  section: WikidataSection,
  offset: number,
  batchSize = 20,
): string {
  if (!(section in SECTION_CLASSES)) {
    throw new RangeError("Unsupported Wikidata entertainment section.");
  }
  if (!Number.isSafeInteger(offset) || offset < 0) {
    throw new RangeError("Wikidata offset must be a safe non-negative integer.");
  }
  if (!Number.isSafeInteger(batchSize) || batchSize < 1 || batchSize > 50) {
    throw new RangeError("Wikidata batch size must be an integer from 1 to 50.");
  }

  const classes = SECTION_CLASSES[section].map((qid) => `wd:${qid}`).join(" ");
  return `
    SELECT ?film ?filmLabel ?filmDescription ?releaseDate ?genres
    WHERE {
      VALUES ?kind { ${classes} }
      ?film wdt:P31 ?kind.
      ?film rdfs:label ?filmLabel.
      FILTER(LANG(?filmLabel) = "es")
      OPTIONAL {
        ?film schema:description ?filmDescription.
        FILTER(LANG(?filmDescription) = "es")
      }
      OPTIONAL { ?film wdt:P577 ?releaseDate. }
      OPTIONAL {
        ?film wdt:P136 ?genre.
        ?genre rdfs:label ?genres.
        FILTER(LANG(?genres) = "es")
      }
    }
    ORDER BY ?film
    LIMIT ${batchSize} OFFSET ${offset}
  `;
}
