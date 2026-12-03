import type { CommonsImage } from "./commons-image-response.ts";

export type ExistingWikidataImageMetadata = {
  poster_url?: string | null;
  license?: string | null;
  credit?: string | null;
};

export type WikidataImageMetadata = {
  poster_url: string | null;
  license: string;
  credit: string;
};

/**
 * Optional Commons lookups must never erase verified metadata already stored
 * for the same Wikidata entity. A newly validated image replaces old metadata;
 * otherwise the prior values are retained, including after provider failures.
 */
export function buildWikidataImageMetadata(
  qid: string,
  image: CommonsImage | undefined,
  existing?: ExistingWikidataImageMetadata,
): WikidataImageMetadata {
  if (image) {
    return {
      poster_url: image.url,
      license: `Datos estructurados: CC0; imagen: ${image.license}`,
      credit: `Datos: Wikidata (${qid}); imagen: ${image.credit} — Wikimedia Commons`,
    };
  }

  return {
    poster_url: typeof existing?.poster_url === "string" ? existing.poster_url : null,
    license: typeof existing?.license === "string" && existing.license.trim()
      ? existing.license
      : "Datos estructurados: CC0",
    credit: typeof existing?.credit === "string" && existing.credit.trim()
      ? existing.credit
      : `Datos: Wikidata (${qid})`,
  };
}
