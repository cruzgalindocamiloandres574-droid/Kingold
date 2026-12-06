import assert from "node:assert/strict";
import test from "node:test";
import { isCatalogSyncMethodAllowed } from "./catalog-sync-method.ts";

test("only a cron bearer may invoke the scheduled GET", () => {
  assert.equal(isCatalogSyncMethodAllowed("GET", true, false), true);
  assert.equal(isCatalogSyncMethodAllowed("POST", true, false), false);
  assert.equal(isCatalogSyncMethodAllowed("GET", false, true), false);
});

test("an authenticated administrator must use POST for manual sync", () => {
  assert.equal(isCatalogSyncMethodAllowed("POST", false, true), true);
  assert.equal(isCatalogSyncMethodAllowed("GET", false, true), false);
  assert.equal(isCatalogSyncMethodAllowed("HEAD", false, true), false);
});

test("unauthenticated callers cannot invoke sync with either method", () => {
  assert.equal(isCatalogSyncMethodAllowed("GET", false, false), false);
  assert.equal(isCatalogSyncMethodAllowed("POST", false, false), false);
});


test("manual admin POST uses the user's RLS session, never the cron path", async () => {
  const { usesAdminSessionForManualCatalogSync } = await import("./catalog-sync-method.ts");
  assert.equal(usesAdminSessionForManualCatalogSync("POST", false, true), true);
  assert.equal(usesAdminSessionForManualCatalogSync("GET", false, true), false);
  assert.equal(usesAdminSessionForManualCatalogSync("POST", true, true), false);
  assert.equal(usesAdminSessionForManualCatalogSync("GET", true, false), false);
  assert.equal(usesAdminSessionForManualCatalogSync("POST", false, false), false);
});
