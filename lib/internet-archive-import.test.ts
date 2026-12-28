import assert from "node:assert/strict";
import test from "node:test";
import {
  buildInternetArchiveCatalogRow,
  getInternetArchiveImportSourceKey,
  getInternetArchivePageProgress,
  getInternetArchiveCommercialLicense,
  parseInternetArchiveRuntimeSeconds,
  parseInternetArchiveSearchPage,
  parseInternetArchiveItemRuntimeSeconds,
  shouldIncludeInternetArchiveRowForSection,
  shouldReclassifyPendingInternetArchiveRuntime,
} from "./internet-archive-import.ts";

test("keeps the historical short-film backfill on an independent checkpoint", () => {
  assert.equal(getInternetArchiveImportSourceKey("short"), "internet_archive_prelinger_short");
  assert.equal(getInternetArchiveImportSourceKey("documentary"), "internet_archive_prelinger_documentary");
  assert.equal(getInternetArchiveImportSourceKey("short", "backfill"), "internet_archive_prelinger_short_backfill_v1");
  assert.throws(() => getInternetArchiveImportSourceKey("documentary", "backfill"), /solo está habilitada para cortometrajes/);
});

test("advances full Internet Archive pages without completing early", () => {
  assert.deepEqual(
    getInternetArchivePageProgress(0, {
      total: 45,
      docs: Array.from({ length: 20 }, (_, index) => ({ identifier: "item-" + index })),
    }),
    { nextOffset: 20, complete: false },
  );
});

test("accepts a partial final page only when the provider total is reached", () => {
  assert.deepEqual(
    getInternetArchivePageProgress(20, {
      total: 25,
      docs: Array.from({ length: 5 }, (_, index) => ({ identifier: "last-" + index })),
    }),
    { nextOffset: 25, complete: true },
  );
});

test("preserves the current checkpoint when the provider returns a truncated non-final page", () => {
  assert.throws(
    () => getInternetArchivePageProgress(20, {
      total: 45,
      docs: Array.from({ length: 7 }, (_, index) => ({ identifier: "partial-" + index })),
    }),
    /página parcial antes del final/,
  );
  assert.throws(
    () => getInternetArchivePageProgress(20, { total: 45, docs: [] }),
    /página parcial antes del final/,
  );
});

test("recognizes only the curated Creative Commons and public-domain declarations", () => {
  assert.equal(getInternetArchiveCommercialLicense("http://creativecommons.org/licenses/by/4.0/")?.label, "Creative Commons Atribución (CC BY)");
  assert.equal(getInternetArchiveCommercialLicense("https://creativecommons.org/licenses/by-sa/3.0/")?.url, "https://creativecommons.org/licenses/by-sa/3.0/");
  assert.equal(getInternetArchiveCommercialLicense("https://creativecommons.org/publicdomain/zero/1.0/")?.url, "https://creativecommons.org/publicdomain/zero/1.0/");
});

test("does not treat non-commercial, no-derivatives, unknown or spoofed URLs as cleared licences", () => {
  for (const license of [
    "https://creativecommons.org/licenses/by-nc/4.0/",
    "https://creativecommons.org/licenses/by-nc-sa/4.0/",
    "https://creativecommons.org/licenses/by-nd/4.0/",
    "https://creativecommons.org/licenses/by-nc-nd/4.0/",
    "https://creativecommons.org/licenses/gpl/3.0/",
    "https://creativecommons.org.evil.example/licenses/by/4.0/",
    "javascript:alert(1)",
    "",
  ]) {
    assert.equal(getInternetArchiveCommercialLicense(license), null, license);
  }
});

test("normalizes HTTP licence metadata to the canonical HTTPS licence URL", () => {
  assert.deepEqual(getInternetArchiveCommercialLicense("http://creativecommons.org/licenses/by/4.0/"), {
    url: "https://creativecommons.org/licenses/by/4.0/",
    label: "Creative Commons Atribución (CC BY)",
  });
});

test("parses runtime values in seconds, MM:SS and HH:MM:SS formats", () => {
  assert.equal(parseInternetArchiveRuntimeSeconds(125), 125);
  assert.equal(parseInternetArchiveRuntimeSeconds("12:34"), 754);
  assert.equal(parseInternetArchiveRuntimeSeconds("01:02:03"), 3723);
  assert.equal(parseInternetArchiveRuntimeSeconds("not-a-runtime"), null);
  assert.equal(parseInternetArchiveRuntimeSeconds("12:99"), null);
});

test("rejects implausible Archive.org runtime numbers instead of displaying them as multi-year films", () => {
  assert.equal(parseInternetArchiveRuntimeSeconds(575848023), null);
  assert.equal(parseInternetArchiveRuntimeSeconds("575848023"), null);
  assert.equal(parseInternetArchiveRuntimeSeconds("25:00:00"), null);
  assert.equal(parseInternetArchiveRuntimeSeconds("24 hr"), 86400);
  assert.equal(
    parseInternetArchiveItemRuntimeSeconds({
      metadata: { runtime: 575848023 },
      files: [{ name: "film.mp4", format: "MPEG4", length: "01:35:58" }],
    }),
    5758,
  );
});

test("validates the Internet Archive advanced search response shape", () => {
  assert.deepEqual(
    parseInternetArchiveSearchPage({ response: { numFound: 4, docs: [{ identifier: "one" }, null, "invalid"] } }),
    { total: 4, docs: [{ identifier: "one" }] },
  );
  assert.throws(() => parseInternetArchiveSearchPage({ response: { numFound: "many", docs: [] } }));
  assert.throws(() => parseInternetArchiveSearchPage({ response: { numFound: 1 } }));
  assert.throws(
    () => parseInternetArchiveSearchPage({ error: "Invalid field list" }),
    /rechazó la consulta: Invalid field list/,
  );
  assert.throws(
    () => parseInternetArchiveSearchPage({ message: "upstream unavailable" }),
    /upstream unavailable/,
  );
});

test("maps records with declared licences into metadata-only, non-playable catalogue rows", () => {
  const row = buildInternetArchiveCatalogRow({
    identifier: "prelinger-film-01",
    title: "An archival educational film",
    licenseurl: "http://creativecommons.org/licenses/by/4.0/",
    creator: "Prelinger Archives",
    date: "1954",
    description: "A short documentary.",
    runtime: "00:12:00",
  });

  assert.ok(row);
  assert.equal(row.content_type, "short");
  assert.equal(row.release_year, 1954);
  assert.equal(row.runtime_minutes, 12);
  assert.equal(row.status, "soon");
  assert.equal(row.published, false);
  assert.equal(row.video_url, null);
  assert.equal(row.audio_url, null);
  assert.equal(row.poster_url, null);
  assert.equal(row.content_metadata.commercial_reuse_permitted, false);
  assert.equal(row.content_metadata.direct_playback_enabled, false);
  assert.equal(row.content_metadata.rights_review_status, "manual_review_required");
  assert.equal(row.content_metadata.declared_license_label, "Creative Commons Atribución (CC BY)");
});

test("keeps records with missing or non-commercial licence declarations pending rights review", () => {
  for (const licenseurl of [undefined, "https://creativecommons.org/licenses/by-nc/4.0/"]) {
    const row = buildInternetArchiveCatalogRow({
      identifier: "prelinger-pending-01",
      title: "Archival record pending review",
      licenseurl,
      runtime: "00:45:00",
    });
    assert.ok(row);
    assert.equal(row.content_type, "documentary");
    assert.equal(row.content_metadata.rights_review_status, "manual_review_required");
    assert.equal(row.content_metadata.commercial_reuse_permitted, false);
    assert.equal(row.published, false);
    assert.equal(row.content_metadata.direct_playback_enabled, false);
  }
});

test("keeps unknown-runtime records in short imports for the later review queue only", () => {
  const unknown = { identifier: "prelinger-no-runtime-2", title: "Runtime not indexed" };
  const unknownRow = buildInternetArchiveCatalogRow(unknown);
  assert.ok(unknownRow);
  assert.equal(shouldIncludeInternetArchiveRowForSection(unknownRow, unknown, "short"), true);
  assert.equal(shouldIncludeInternetArchiveRowForSection(unknownRow, unknown, "documentary"), true);

  const confirmedShort = { identifier: "prelinger-short-2", title: "Confirmed short", runtime: 900 };
  const shortRow = buildInternetArchiveCatalogRow(confirmedShort);
  assert.ok(shortRow);
  assert.equal(shouldIncludeInternetArchiveRowForSection(shortRow, confirmedShort, "short"), true);

  const longFeature = { identifier: "prelinger-long-2", title: "Long documentary", runtime: 2400 };
  const documentaryRow = buildInternetArchiveCatalogRow(longFeature);
  assert.ok(documentaryRow);
  assert.equal(shouldIncludeInternetArchiveRowForSection(documentaryRow, longFeature, "short"), false);
});

test("keeps records without runtime as documentary metadata pending classification", () => {
  const row = buildInternetArchiveCatalogRow({
    identifier: "prelinger-no-runtime",
    title: "Archival record without runtime",
  });
  assert.ok(row);
  assert.equal(row.content_type, "documentary");
  assert.equal(row.duration, null);
  assert.equal(row.runtime_minutes, null);
  assert.equal(row.content_metadata.runtime_review_required, true);
});

test("classifies features of 30 minutes or longer as documentaries", () => {
  const row = buildInternetArchiveCatalogRow({
    identifier: "prelinger-documentary-02",
    title: "Long-form documentary",
    licenseurl: "https://creativecommons.org/licenses/by-sa/4.0/",
    runtime: "00:30:00",
  });
  assert.equal(row?.content_type, "documentary");
});

test("rejects records without a safe identifier or title", () => {
  const base = {
    identifier: "prelinger-film-03",
    title: "Incomplete record",
    runtime: 600,
  };
  assert.equal(buildInternetArchiveCatalogRow({ ...base, identifier: "../other" }), null);
  assert.equal(buildInternetArchiveCatalogRow({ ...base, title: "" }), null);
});
test("parses human-readable Archive runtimes and video-file lengths", () => {
  assert.equal(parseInternetArchiveRuntimeSeconds("27 min 13 sec"), 1633);
  assert.equal(parseInternetArchiveItemRuntimeSeconds({ metadata: { length: "00:22:00" } }), 1320);
  assert.equal(parseInternetArchiveItemRuntimeSeconds({ metadata: { duration: "00:24:30" } }), 1470);
  assert.equal(parseInternetArchiveRuntimeSeconds("1 hr 2 min"), 3720);
  assert.equal(parseInternetArchiveRuntimeSeconds("45 seconds"), 45);
  assert.equal(parseInternetArchiveItemRuntimeSeconds({ metadata: { runtime: "00:12:34" } }), 754);
  assert.equal(parseInternetArchiveItemRuntimeSeconds({
    metadata: {},
    files: [
      { name: "cover.jpg", format: "JPEG", length: "00:00:01" },
      { name: "film.mp4", format: "MPEG4", length: "00:18:30" },
      { name: "film.mpg", format: "MPEG2", length: "00:18:29" },
    ],
  }), 1110);
  assert.equal(parseInternetArchiveItemRuntimeSeconds({
    metadata: {},
    files: [{ name: "film.flv", format: "Flash Video", length: "00:19:00" }],
  }), 1140);
  assert.equal(parseInternetArchiveItemRuntimeSeconds({ metadata: {}, files: [{ name: "book.mp3", format: "MP3", length: "00:30:00" }] }), null);
});

test("reclassifies only unpublished Prelinger documentaries still awaiting runtime review", () => {
  const pending = {
    published: false,
    content_type: "documentary",
    content_metadata: {
      catalog_provider: "internet_archive",
      provider_id: "prelinger-item-1",
      runtime_review_required: true,
      rights_review_status: "manual_review_required",
      commercial_reuse_permitted: false,
    },
  };
  assert.equal(shouldReclassifyPendingInternetArchiveRuntime(pending, "prelinger-item-1"), true);
  assert.equal(shouldReclassifyPendingInternetArchiveRuntime({ ...pending, published: true }, "prelinger-item-1"), false);
  assert.equal(shouldReclassifyPendingInternetArchiveRuntime({
    ...pending,
    content_metadata: { provider_id: "prelinger-item-1", runtime_review_required: false },
  }, "prelinger-item-1"), false);
  assert.equal(shouldReclassifyPendingInternetArchiveRuntime({
    ...pending,
    content_type: "short",
  }, "prelinger-item-1"), false);
  assert.equal(shouldReclassifyPendingInternetArchiveRuntime({
    ...pending,
    content_metadata: { ...pending.content_metadata, commercial_reuse_permitted: true },
  }, "prelinger-item-1"), false);
  assert.equal(shouldReclassifyPendingInternetArchiveRuntime({
    ...pending,
    content_metadata: { ...pending.content_metadata, rights_review_status: "verified_open_license" },
  }, "prelinger-item-1"), false);
  assert.equal(shouldReclassifyPendingInternetArchiveRuntime(pending, "different-provider-id"), false);
});
