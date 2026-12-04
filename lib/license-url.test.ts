import assert from "node:assert/strict";
import test from "node:test";
import { getLicenseUrl } from "./license-url.ts";

test("preserves the exact CC license family including NC and ND restrictions", () => {
  assert.equal(getLicenseUrl("CC BY 4.0"), "https://creativecommons.org/licenses/by/4.0/");
  assert.equal(getLicenseUrl("CC BY-SA 3.0"), "https://creativecommons.org/licenses/by-sa/3.0/");
  assert.equal(getLicenseUrl("CC BY-NC 4.0"), "https://creativecommons.org/licenses/by-nc/4.0/");
  assert.equal(getLicenseUrl("CC BY-ND 4.0"), "https://creativecommons.org/licenses/by-nd/4.0/");
  assert.equal(getLicenseUrl("CC BY-NC-SA 4.0"), "https://creativecommons.org/licenses/by-nc-sa/4.0/");
  assert.equal(getLicenseUrl("CC BY-NC-ND 4.0"), "https://creativecommons.org/licenses/by-nc-nd/4.0/");
});

test("supports full-name license labels and US jurisdiction links", () => {
  assert.equal(
    getLicenseUrl("Attribution-NonCommercial-NoDerivatives 3.0 United States"),
    "https://creativecommons.org/licenses/by-nc-nd/3.0/us/",
  );
  assert.equal(
    getLicenseUrl("Attribution-ShareAlike 3.0 US"),
    "https://creativecommons.org/licenses/by-sa/3.0/us/",
  );
});

test("handles public-domain and unknown labels without inventing a license", () => {
  assert.equal(getLicenseUrl("Public Domain Mark 1.0"), "https://creativecommons.org/publicdomain/mark/1.0/");
  assert.equal(getLicenseUrl("CC0 1.0"), "https://creativecommons.org/publicdomain/zero/1.0/");
  assert.equal(getLicenseUrl("Dominio público"), "https://www.cancilleria.gov.co/normograma/compilacion/docs/ley_0023_1982.htm");
  assert.equal(getLicenseUrl("Licencia pendiente"), "https://creativecommons.org/share-your-work/cclicenses/");
  assert.equal(getLicenseUrl("Licencia pendiente 3.0"), "https://creativecommons.org/share-your-work/cclicenses/");
  assert.equal(getLicenseUrl(null), "https://creativecommons.org/share-your-work/cclicenses/");
});
