import assert from "node:assert/strict";
import test from "node:test";
import { summarizeCatalogSyncError } from "./catalog-sync-error.ts";

test("includes source, provider message, PostgREST code and HTTP status", () => {
  const error = Object.assign(new Error("Bad Request"), {
    code: "PGRST301",
    status: 400,
    details: "Internal database details are intentionally omitted",
  });

  assert.deepEqual(summarizeCatalogSyncError("wikidata", error), {
    source: "wikidata",
    errorName: "Error",
    message: "Bad Request",
    code: "PGRST301",
    status: 400,
  });
});

test("redacts bearer credentials and sensitive query parameters", () => {
  const error = new Error(
    "Request failed Bearer very-secret https://example.test/?token=query-secret&mode=sync",
  );
  const summary = summarizeCatalogSyncError("librivox", error);

  assert.equal(summary.source, "librivox");
  assert.equal(summary.message.includes("very-secret"), false);
  assert.equal(summary.message.includes("query-secret"), false);
  assert.match(summary.message, /Bearer \[redacted\]/);
  assert.match(summary.message, /token=\[redacted\]/);
});

test("handles unknown errors without leaking arbitrary object fields", () => {
  const summary = summarizeCatalogSyncError("wikidata", {
    message: "Provider unavailable",
    code: "UPSTREAM_BAD_REQUEST",
    statusCode: 502,
    secret: "must-not-be-logged",
  });

  assert.deepEqual(summary, {
    source: "wikidata",
    errorName: "UnknownError",
    message: "Provider unavailable",
    code: "UPSTREAM_BAD_REQUEST",
    status: 502,
  });
});

test("supports the admin-only LibriVox track sync source", () => {
  const summary = summarizeCatalogSyncError("librivox-tracks", new Error("Track import failed"));
  assert.equal(summary.source, "librivox-tracks");
  assert.equal(summary.message, "Track import failed");
});

test("uses a safe fallback for non-error values", () => {
  assert.deepEqual(summarizeCatalogSyncError("librivox", null), {
    source: "librivox",
    errorName: "UnknownError",
    message: "Error de origen o base de datos",
  });
});
