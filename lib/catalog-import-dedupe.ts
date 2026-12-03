export type LibriVoxCatalogRow = {
  title: string;
  catalog_source: string;
};

export type WikidataCatalogRow = {
  title: string;
  wikidata_id: string;
};

export type ExistingWikidataTitle = {
  title: string;
  wikidata_id: string | null;
};

/**
 * Respect the database's global unique title index and avoid importing a
 * second LibriVox record for an already-known provider URL.
 */
export function filterNewLibriVoxRows<T extends LibriVoxCatalogRow>(
  candidates: readonly T[],
  existingCatalogSources: Iterable<string>,
  existingTitles: Iterable<string>,
): T[] {
  const knownSources = new Set(existingCatalogSources);
  const knownTitles = new Set(existingTitles);
  const accepted: T[] = [];

  for (const row of candidates) {
    const title = row.title.trim();
    const source = row.catalog_source.trim();
    if (!title || !source) {
      continue;
    }

    // Reserve the provider URL even when this title conflicts with another
    // catalogue record, so a second malformed duplicate URL cannot slip in.
    const sourceAlreadySeen = knownSources.has(source);
    knownSources.add(source);
    if (sourceAlreadySeen || knownTitles.has(title)) {
      continue;
    }

    knownTitles.add(title);
    accepted.push(row);
  }

  return accepted;
}

/**
 * A Wikidata record may update its own existing row, but it must not take a
 * title already owned by a different source/QID. Also deduplicate titles in
 * the incoming provider batch before sending the upsert.
 */
export function filterWikidataRowsWithoutTitleConflicts<T extends WikidataCatalogRow>(
  candidates: readonly T[],
  existingTitles: readonly ExistingWikidataTitle[],
): T[] {
  const titleOwners = new Map<string, string | null>();
  for (const row of existingTitles) {
    const title = row.title.trim();
    if (title && !titleOwners.has(title)) {
      titleOwners.set(title, row.wikidata_id);
    }
  }

  const seenTitles = new Set<string>();
  const seenQids = new Set<string>();
  const accepted: T[] = [];
  for (const row of candidates) {
    const title = row.title.trim();
    const qid = row.wikidata_id.trim();
    if (!title || !qid || seenTitles.has(title) || seenQids.has(qid)) continue;

    if (titleOwners.has(title) && titleOwners.get(title) !== qid) {
      continue;
    }

    seenTitles.add(title);
    seenQids.add(qid);
    accepted.push(row);
  }

  return accepted;
}
