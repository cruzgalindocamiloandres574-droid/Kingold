import assert from "node:assert/strict";
import test from "node:test";
import {
  CATALOG_IMPORT_LOCK_LEASE_MS,
  createCatalogImportLockUntil,
  isCatalogImportLockActive,
} from "./catalog-import-lock.ts";

test("creates a future lease timestamp with the configured expiry", () => {
  const now = Date.UTC(2026, 11, 3, 12, 0, 0);
  assert.equal(
    createCatalogImportLockUntil(now),
    new Date(now + CATALOG_IMPORT_LOCK_LEASE_MS).toISOString(),
  );
});

test("recognizes only a future lease marker as active", () => {
  const now = Date.UTC(2026, 11, 3, 12, 0, 0);
  assert.equal(isCatalogImportLockActive(new Date(now + 1).toISOString(), now), true);
  assert.equal(isCatalogImportLockActive(new Date(now).toISOString(), now), false);
  assert.equal(isCatalogImportLockActive(new Date(now - 1).toISOString(), now), false);
  assert.equal(isCatalogImportLockActive(null, now), false);
  assert.equal(isCatalogImportLockActive("not a timestamp", now), false);
});
