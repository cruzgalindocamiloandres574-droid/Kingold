import assert from "node:assert/strict";
import test from "node:test";
import { buildWikidataImageMetadata } from "./wikidata-image-metadata.ts";

test("preserves existing poster, image license and credit when no new image is returned", () => {
  assert.deepEqual(
    buildWikidataImageMetadata("Q123", undefined, {
      poster_url: "https://upload.wikimedia.org/wikipedia/commons/poster.jpg",
      license: "Datos estructurados: CC0; imagen: CC BY-SA 4.0",
      credit: "Datos: Wikidata (Q123); imagen: Artist — Wikimedia Commons",
    }),
    {
      poster_url: "https://upload.wikimedia.org/wikipedia/commons/poster.jpg",
      license: "Datos estructurados: CC0; imagen: CC BY-SA 4.0",
      credit: "Datos: Wikidata (Q123); imagen: Artist — Wikimedia Commons",
    },
  );
});

test("uses a newly validated Commons image and its attribution", () => {
  assert.deepEqual(
    buildWikidataImageMetadata("Q456", {
      url: "https://upload.wikimedia.org/wikipedia/commons/new.jpg",
      license: "CC BY 4.0",
      credit: "New Artist",
    }, {
      poster_url: "https://upload.wikimedia.org/wikipedia/commons/old.jpg",
      license: "old license",
      credit: "old credit",
    }),
    {
      poster_url: "https://upload.wikimedia.org/wikipedia/commons/new.jpg",
      license: "Datos estructurados: CC0; imagen: CC BY 4.0",
      credit: "Datos: Wikidata (Q456); imagen: New Artist — Wikimedia Commons",
    },
  );
});

test("provides safe structured-data defaults for a new record without an image", () => {
  assert.deepEqual(buildWikidataImageMetadata("Q789", undefined), {
    poster_url: null,
    license: "Datos estructurados: CC0",
    credit: "Datos: Wikidata (Q789)",
  });
});
