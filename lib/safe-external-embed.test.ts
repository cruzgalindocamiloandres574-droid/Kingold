import assert from "node:assert/strict";
import test from "node:test";
import { getSafeExternalEmbedUrl } from "./safe-external-embed.ts";

test("allows the reviewed official embed providers used by the catalogue", () => {
  assert.equal(
    getSafeExternalEmbedUrl("https://www.youtube-nocookie.com/embed/IN6w6GnN-Ic?rel=0"),
    "https://www.youtube-nocookie.com/embed/IN6w6GnN-Ic?rel=0",
  );
  assert.equal(
    getSafeExternalEmbedUrl("https://player.vimeo.com/video/217272461"),
    "https://player.vimeo.com/video/217272461",
  );
  assert.equal(
    getSafeExternalEmbedUrl("https://archive.org/embed/BarceloneEtSonParc"),
    "https://archive.org/embed/BarceloneEtSonParc",
  );
  assert.equal(
    getSafeExternalEmbedUrl("https://video.blender.org/videos/embed/pAQiVCgv2CsLg79KKXUoMw?p2p=0"),
    "https://video.blender.org/videos/embed/pAQiVCgv2CsLg79KKXUoMw?p2p=0",
  );
  for (const id of [
    "2PcJe5aZqozRvH7MJ8BTmC",
    "xymLD6rkpHNug3fzzMyhmZ",
    "dnayqfMS4PAE9pSZ3kyVUb",
    "8B5QmoLSS3mWJ4fmZZu3Ye",
    "mziZQzmf95pGMSqk7BPZvi",
  ]) {
    const embedUrl = `https://video.blender.org/videos/embed/${id}?p2p=0`;
    assert.equal(getSafeExternalEmbedUrl(embedUrl), embedUrl);
  }
});

test("rejects providers outside the reviewed allowlist", () => {
  assert.equal(getSafeExternalEmbedUrl("https://attacker.example/embed/video"), undefined);
  assert.equal(getSafeExternalEmbedUrl("https://www.youtube.com/embed/IN6w6GnN-Ic"), undefined);
  assert.equal(getSafeExternalEmbedUrl("https://youtube-nocookie.com/embed/IN6w6GnN-Ic"), undefined);
  assert.equal(getSafeExternalEmbedUrl("https://video.blender.org/w/pAQiVCgv2CsLg79KKXUoMw"), undefined);
  assert.equal(getSafeExternalEmbedUrl("https://video.blender.org/videos/watch/264ff760-803e-430e-8d81-15648e904183"), undefined);
  assert.equal(getSafeExternalEmbedUrl("https://video.blender.org.evil.example/videos/embed/pAQiVCgv2CsLg79KKXUoMw"), undefined);
});

test("rejects insecure URLs and authority confusion", () => {
  assert.equal(getSafeExternalEmbedUrl("http://www.youtube-nocookie.com/embed/IN6w6GnN-Ic"), undefined);
  assert.equal(getSafeExternalEmbedUrl("https://user:pass@www.youtube-nocookie.com/embed/IN6w6GnN-Ic"), undefined);
  assert.equal(getSafeExternalEmbedUrl("https://www.youtube-nocookie.com:8443/embed/IN6w6GnN-Ic"), undefined);
  assert.equal(getSafeExternalEmbedUrl("https://www.youtube-nocookie.com.evil.example/embed/IN6w6GnN-Ic"), undefined);
});

test("rejects non-embed paths, fragments, malformed values, and non-strings", () => {
  assert.equal(getSafeExternalEmbedUrl("https://www.youtube-nocookie.com/watch?v=IN6w6GnN-Ic"), undefined);
  assert.equal(getSafeExternalEmbedUrl("https://archive.org/details/BarceloneEtSonParc"), undefined);
  assert.equal(getSafeExternalEmbedUrl("https://player.vimeo.com/video/abc123"), undefined);
  assert.equal(getSafeExternalEmbedUrl("https://archive.org/embed/item#fragment"), undefined);
  assert.equal(getSafeExternalEmbedUrl("javascript:alert(1)"), undefined);
  assert.equal(getSafeExternalEmbedUrl("not a url"), undefined);
  assert.equal(getSafeExternalEmbedUrl(null), undefined);
  assert.equal(getSafeExternalEmbedUrl({ url: "https://archive.org/embed/item" }), undefined);
});
