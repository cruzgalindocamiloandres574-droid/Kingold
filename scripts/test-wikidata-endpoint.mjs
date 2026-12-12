import assert from "node:assert/strict";

const endpoint = "https://query-next.wikidata.org/sparql?timeout=25s";
const query = `
  SELECT ?film ?filmLabel
  WHERE {
    ?film wdt:P31 wd:Q11424.
    ?film rdfs:label ?filmLabel.
    FILTER(LANG(?filmLabel) = "es")
  }
  ORDER BY ?film
  LIMIT 20 OFFSET 0
`;

const response = await fetch(endpoint, {
  method: "POST",
  headers: {
    "Content-Type": "application/x-www-form-urlencoded",
    "Accept": "application/sparql-results+json",
    "User-Agent": "NOIRVAULT-CI/7.0 (catalog query smoke test)",
  },
  body: new URLSearchParams({ query }),
  signal: AbortSignal.timeout(28_000),
});

if (!response.ok) {
  const detail = (await response.text()).slice(0, 240);
  throw new Error(`WDQS v2 returned HTTP ${response.status}: ${detail}`);
}

const payload = await response.json();
const bindings = payload?.results?.bindings;
assert.ok(Array.isArray(bindings), "WDQS response must contain results.bindings");
assert.ok(bindings.length > 0, "WDQS must return Spanish-labelled film records");

for (const binding of bindings) {
  const filmUrl = new URL(binding?.film?.value || "https://invalid.example/");
  assert.ok(
    filmUrl.protocol === "http:" || filmUrl.protocol === "https:",
    "each film must use HTTP(S)",
  );
  assert.equal(filmUrl.hostname, "www.wikidata.org");
  const qid = filmUrl.pathname.startsWith("/entity/")
    ? filmUrl.pathname.slice("/entity/".length)
    : "";
  assert.match(
    qid,
    new RegExp("^Q[1-9][0-9]*$"),
    "each film must have a valid Wikidata entity path",
  );
  assert.ok(
    typeof binding?.filmLabel?.value === "string" && binding.filmLabel.value.trim(),
    "each film must have a non-empty Spanish label",
  );
}

const concertQuery = `
  SELECT ?film ?filmLabel
  WHERE {
    ?film wdt:P136 wd:Q430525.
    ?film rdfs:label ?filmLabel.
    FILTER(LANG(?filmLabel) = "es")
  }
  ORDER BY ?film
  LIMIT 20 OFFSET 0
`;

const concertResponse = await fetch(endpoint, {
  method: "POST",
  headers: {
    "Content-Type": "application/x-www-form-urlencoded",
    "Accept": "application/sparql-results+json",
    "User-Agent": "NOIRVAULT-CI/7.0 (concert film query smoke test)",
  },
  body: new URLSearchParams({ query: concertQuery }),
  signal: AbortSignal.timeout(28_000),
});
if (!concertResponse.ok) {
  const detail = (await concertResponse.text()).slice(0, 240);
  throw new Error(`WDQS v2 concert film query returned HTTP ${concertResponse.status}: ${detail}`);
}
const concertPayload = await concertResponse.json();
const concertBindings = concertPayload?.results?.bindings;
assert.ok(Array.isArray(concertBindings), "concert film query must return results.bindings");
assert.ok(concertBindings.length > 0, "WDQS must return Spanish-labelled concert film records");
for (const binding of concertBindings) {
  const filmUrl = new URL(binding?.film?.value || "https://invalid.example/");
  assert.equal(filmUrl.hostname, "www.wikidata.org");
  assert.match(filmUrl.pathname, /^\/entity\/Q[1-9][0-9]*$/);
  assert.ok(typeof binding?.filmLabel?.value === "string" && binding.filmLabel.value.trim());
}

console.log(`WDQS v2 smoke test passed: ${bindings.length} Spanish-labelled film records and ${concertBindings.length} concert film records.`)
