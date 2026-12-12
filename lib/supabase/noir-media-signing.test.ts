import assert from "node:assert/strict";
import test from "node:test";
import { parseNoirStorageReference } from "./noir-media-signing.ts";

const validPath =
  "catalog/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa/bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb-film.mp4";

test("accepts an owned NOIR media storage reference with video kind", () => {
  assert.deepEqual(parseNoirStorageReference({
    storage_bucket: "noir-media",
    storage_path: validPath,
    storage_media_type: "video",
  }), {
    bucket: "noir-media",
    path: validPath,
    kind: "video",
  });
});

test("accepts an owned NOIR media storage reference with audio kind", () => {
  assert.equal(parseNoirStorageReference({
    storage_bucket: "noir-media",
    storage_path: validPath.replace(".mp4", ".mp3"),
    storage_media_type: "audio",
  })?.kind, "audio");
});

test("rejects other buckets, path traversal, unknown media kinds, and malformed paths", () => {
  assert.equal(parseNoirStorageReference({
    storage_bucket: "public",
    storage_path: validPath,
    storage_media_type: "video",
  }), null);
  assert.equal(parseNoirStorageReference({
    storage_bucket: "noir-media",
    storage_path: "../private/movie.mp4",
    storage_media_type: "video",
  }), null);
  assert.equal(parseNoirStorageReference({
    storage_bucket: "noir-media",
    storage_path: validPath,
    storage_media_type: "image",
  }), null);
  assert.equal(parseNoirStorageReference(null), null);
  assert.equal(parseNoirStorageReference({}), null);
});
