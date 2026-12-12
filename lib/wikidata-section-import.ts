export type WikidataSection = "anime" | "manga" | "series" | "podcast" | "concert";

const SECTION_CLASSES: Partial<Record<WikidataSection, string[]>> = {
  anime: ["Q1107", "Q63952888", "Q20650540"],
  manga: ["Q8274", "Q21198342"],
  series: ["Q5398426", "Q581714"],
  podcast: ["Q24634210"],
};

const SUPPORTED_SECTIONS: WikidataSection[] = ["anime", "manga", "series", "podcast", "concert"];

export function buildWikidataSectionQuery(
  section: WikidataSection,
  offset: number,
  batchSize = 20,
): string {
  if (!SUPPORTED_SECTIONS.includes(section)) {
    throw new RangeError("Unsupported Wikidata entertainment section.");
  }
  if (!Number.isSafeInteger(offset) || offset < 0) {
    throw new RangeError("Wikidata offset must be a safe non-negative integer.");
  }
  if (!Number.isSafeInteger(batchSize) || batchSize < 1 || batchSize > 50) {
    throw new RangeError("Wikidata batch size must be an integer from 1 to 50.");
  }

  const sectionPattern = section === "concert"
    ? "?film wdt:P136 wd:Q430525."
    : `VALUES ?kind { ${(SECTION_CLASSES[section] || []).map((qid) => `wd:${qid}`).join(" ")} }
      ?film wdt:P31 ?kind.`;

  return `
    SELECT DISTINCT ?film ?filmLabel ?filmDescription ?releaseDate
    WHERE {
      ${sectionPattern}
      ?film rdfs:label ?filmLabel.
      FILTER(LANG(?filmLabel) = "es")
      OPTIONAL {
        ?film schema:description ?filmDescription.
        FILTER(LANG(?filmDescription) = "es")
      }
      OPTIONAL { ?film wdt:P577 ?releaseDate. }
    }
    ORDER BY ?film
    LIMIT ${batchSize} OFFSET ${offset}
  `;
}
