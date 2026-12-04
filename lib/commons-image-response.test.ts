import assert from "node:assert/strict";
import test from "node:test";
import { parseCommonsImageResponse } from "./commons-image-response.ts";

test("accepts a Commons thumbnail with an approved Creative Commons license", () => {
  const images = parseCommonsImageResponse({
    query: {
      pages: [{
        title: "File:Example poster.jpg",
        imageinfo: [{
          thumburl: "https://upload.wikimedia.org/wikipedia/commons/thumb/a/ab/Example.jpg/500px-Example.jpg",
          extmetadata: {
            LicenseShortName: { value: "CC BY-SA 4.0" },
            Artist: { value: "Example Artist" },
          },
        }],
      }],
    },
  });

  assert.deepEqual(images.get("File:Example poster.jpg"), {
    url: "https://upload.wikimedia.org/wikipedia/commons/thumb/a/ab/Example.jpg/500px-Example.jpg",
    license: "CC BY-SA 4.0",
    credit: "Example Artist",
  });
});

test("accepts public-domain and CC0 labels, but skips unknown or restrictive labels", () => {
  const images = parseCommonsImageResponse({
    query: {
      pages: [
        {
          title: "File:Public domain.jpg",
          imageinfo: [{
            thumburl: "https://upload.wikimedia.org/wikipedia/commons/thumb/a/a1/public.jpg/500px-public.jpg",
            extmetadata: { LicenseShortName: { value: "Public domain" } },
          }],
        },
        {
          title: "File:CC0.jpg",
          imageinfo: [{
            thumburl: "https://upload.wikimedia.org/wikipedia/commons/thumb/b/b1/cc0.jpg/500px-cc0.jpg",
            extmetadata: { LicenseShortName: { value: "CC0 1.0" } },
          }],
        },
        {
          title: "File:Unknown.jpg",
          imageinfo: [{
            thumburl: "https://upload.wikimedia.org/wikipedia/commons/thumb/c/c1/unknown.jpg/500px-unknown.jpg",
            extmetadata: { LicenseShortName: { value: "All rights reserved" } },
          }],
        },
      ],
    },
  });

  assert.equal(images.size, 2);
  assert.equal(images.get("File:Public domain.jpg")?.license, "Public domain");
  assert.equal(images.get("File:CC0.jpg")?.license, "CC0 1.0");
  assert.equal(images.has("File:Unknown.jpg"), false);
});

test("rejects untrusted, non-HTTPS, credentialed and malformed thumbnail URLs", () => {
  const invalidUrls = [
    "http://upload.wikimedia.org/wikipedia/commons/image.jpg",
    "https://evil.example/wikipedia/commons/image.jpg",
    "https://upload.wikimedia.org.evil.example/wikipedia/commons/image.jpg",
    "https://user:pass@upload.wikimedia.org/wikipedia/commons/image.jpg",
    "https://upload.wikimedia.org:8443/wikipedia/commons/image.jpg",
    "not a URL",
  ];

  const images = parseCommonsImageResponse({
    query: {
      pages: invalidUrls.map((thumburl, index) => ({
        title: `File:Invalid-${index}.jpg`,
        imageinfo: [{
          thumburl,
          extmetadata: { LicenseShortName: { value: "CC BY 4.0" } },
        }],
      })),
    },
  });

  assert.equal(images.size, 0);
});

test("ignores malformed provider envelopes and individual pages", () => {
  for (const payload of [null, [], {}, { query: {} }, { query: { pages: null } }]) {
    assert.equal(parseCommonsImageResponse(payload).size, 0);
  }

  const images = parseCommonsImageResponse({
    query: {
      pages: [
        null,
        { title: "Category:Not a file", imageinfo: [] },
        { title: "File:Missing metadata.jpg", imageinfo: [{ thumburl: "https://upload.wikimedia.org/wikipedia/commons/x.jpg" }] },
        { title: "File:Missing image.jpg", imageinfo: [{ extmetadata: { LicenseShortName: { value: "CC BY 4.0" } } }] },
      ],
    },
  });

  assert.equal(images.size, 0);
});

test("cleans HTML metadata and falls back to the file title for credit", () => {
  const images = parseCommonsImageResponse({
    query: {
      pages: [{
        title: "File:Fallback credit.jpg",
        imageinfo: [{
          thumburl: "https://upload.wikimedia.org/wikipedia/commons/fallback.jpg",
          extmetadata: {
            LicenseShortName: { value: "<span>CC BY 4.0</span>" },
            Artist: { value: "" },
            Credit: { value: "" },
          },
        }],
      }],
    },
  });

  assert.equal(images.get("File:Fallback credit.jpg")?.license, "CC BY 4.0");
  assert.equal(images.get("File:Fallback credit.jpg")?.credit, "File:Fallback credit.jpg");
});

test("preserves both artist and source credit, while preferring explicit attribution", () => {
  const withArtistAndCredit = parseCommonsImageResponse({
    query: {
      pages: [{
        title: "File:Attributed.jpg",
        imageinfo: [{
          thumburl: "https://upload.wikimedia.org/wikipedia/commons/attributed.jpg",
          extmetadata: {
            LicenseShortName: { value: "CC BY 4.0" },
            Artist: { value: "Example Artist" },
            Credit: { value: "Own work" },
          },
        }],
      }],
    },
  });
  assert.equal(withArtistAndCredit.get("File:Attributed.jpg")?.credit, "Example Artist · Own work");

  const withExplicitAttribution = parseCommonsImageResponse({
    query: {
      pages: [{
        title: "File:Custom attribution.jpg",
        imageinfo: [{
          thumburl: "https://upload.wikimedia.org/wikipedia/commons/custom.jpg",
          extmetadata: {
            LicenseShortName: { value: "CC BY 4.0" },
            Attribution: { value: "Custom attribution line" },
            Artist: { value: "Example Artist" },
            Credit: { value: "Own work" },
          },
        }],
      }],
    },
  });
  assert.equal(withExplicitAttribution.get("File:Custom attribution.jpg")?.credit, "Custom attribution line");
});
