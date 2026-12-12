import assert from "node:assert/strict";
import test from "node:test";
import {
  buildCatalogMediaObjectPath,
  NOIR_MEDIA_MAX_FILE_SIZE,
  sanitizeCatalogMediaFileName,
  validateCatalogMediaFile,
} from "./catalog-media-storage.ts";

test("accepts supported MP4, WebM, and audio files under the 50 MB limit", () => {
  assert.deepEqual(validateCatalogMediaFile({ name: "film.mp4", size: 2_000_000, type: "video/mp4" }), { ok: true, kind: "video" });
  assert.deepEqual(validateCatalogMediaFile({ name: "film.webm", size: 2_000_000, type: "video/webm" }), { ok: true, kind: "video" });
  assert.deepEqual(validateCatalogMediaFile({ name: "book.mp3", size: 2_000_000, type: "audio/mpeg" }), { ok: true, kind: "audio" });
  assert.deepEqual(validateCatalogMediaFile({ name: "chapter.m4b", size: 2_000_000, type: "audio/mp4" }), { ok: true, kind: "audio" });
  assert.deepEqual(validateCatalogMediaFile({ name: "chapter.ogg", size: 2_000_000, type: "audio/ogg" }), { ok: true, kind: "audio" });
  assert.deepEqual(validateCatalogMediaFile({ name: "chapter.opus", size: 2_000_000, type: "audio/opus" }), { ok: true, kind: "audio" });
  assert.deepEqual(validateCatalogMediaFile({ name: "chapter.wav", size: 2_000_000, type: "audio/wav" }), { ok: true, kind: "audio" });
});

test("rejects a file with an unsupported or mismatched media type", () => {
  assert.equal(validateCatalogMediaFile({ name: "film.mov", size: 10, type: "video/quicktime" }).ok, false);
  assert.equal(validateCatalogMediaFile({ name: "film.mp4", size: 10, type: "audio/mpeg" }).ok, false);
  assert.equal(validateCatalogMediaFile({ name: "film.mp4", size: 10, type: "application/octet-stream" }).ok, false);
});

test("rejects empty files and files larger than the current per-file cap", () => {
  assert.equal(validateCatalogMediaFile({ name: "empty.mp4", size: 0, type: "video/mp4" }).ok, false);
  assert.equal(validateCatalogMediaFile({ name: "large.mp4", size: NOIR_MEDIA_MAX_FILE_SIZE + 1, type: "video/mp4" }).ok, false);
});

test("creates storage paths confined to the uploader's catalog folder", () => {
  const path = buildCatalogMediaObjectPath(
    "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
    "../../Mi película final.mp4",
    "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
  );
  assert.equal(path, "catalog/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa/bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb-Mi-pelicula-final.mp4");
  assert.equal(sanitizeCatalogMediaFileName("../../../audio ñandú.m4a"), "audio-nandu.m4a");
  assert.throws(() => buildCatalogMediaObjectPath("not-a-uuid", "film.mp4", "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb"));
});
test("resolves TUS upload URLs only within the trusted Storage endpoint", async () => {
  const { resolveTrustedTusUploadUrl } = await import("./catalog-media-storage.ts");
  const endpoint = "https://project.storage.supabase.co/storage/v1/upload/resumable";
  assert.equal(
    resolveTrustedTusUploadUrl("/storage/v1/upload/resumable/session-123", endpoint),
    "https://project.storage.supabase.co/storage/v1/upload/resumable/session-123",
  );
  assert.equal(
    resolveTrustedTusUploadUrl("https://project.storage.supabase.co/storage/v1/upload/resumable/session-456", endpoint),
    "https://project.storage.supabase.co/storage/v1/upload/resumable/session-456",
  );
  assert.throws(
    () => resolveTrustedTusUploadUrl("https://attacker.example/upload/session-123", endpoint),
    /endpoint seguro/,
  );
  assert.throws(
    () => resolveTrustedTusUploadUrl("https://project.storage.supabase.co/storage/v1/object/sign/noir-media/file", endpoint),
    /endpoint seguro/,
  );
  assert.throws(
    () => resolveTrustedTusUploadUrl("https://user:pass@project.storage.supabase.co/storage/v1/upload/resumable/session", endpoint),
    /endpoint seguro/,
  );
});
