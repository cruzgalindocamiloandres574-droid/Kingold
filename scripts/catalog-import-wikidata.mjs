#!/usr/bin/env node
// Importador por lotes de fichas de metadatos de películas desde Wikidata hacia Supabase.
// Pensado para alcanzar un catálogo grande (p. ej. 10.000 fichas) sin depender del
// importador web de 20 fichas por lote.
//
// Diseño verificado contra el endpoint público QLever de Wikidata:
//   - Paginación keyset numérica sobre el identificador Q (?num > último) con
//     ORDER BY ?num: cobertura exacta, sin solapes, ~0,1 s por página de 500.
//   - Enriquecimiento por lote con VALUES (fecha, descripción, géneros y, opcionalmente,
//     póster con licencia reutilizable de Wikimedia Commons).
//   - Reanudable mediante la tabla catalog_import_state (source: wikidata_script).
//
// Uso:
//   node scripts/catalog-import-wikidata.mjs --target 10000 [--batch 500] [--dry-run] [--images]
//
// Requiere en .env.local (o en el entorno):
//   NEXT_PUBLIC_SUPABASE_URL y SUPABASE_SECRET_KEY (o SUPABASE_SERVICE_ROLE_KEY).
// Con --dry-run sólo consulta Wikidata y muestra una vista previa, sin escribir en la base.

import { readFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";

const QLEVER_ENDPOINT = "https://qlever.cs.uni-freiburg.de/api/wikidata";
const COMMONS_API = "https://commons.wikimedia.org/w/api.php";
const SCRIPT_STATE_SOURCE = "wikidata_script";

const args = process.argv.slice(2);
const flag = (name) => args.includes(name);
const numberArg = (name, fallback, min, max) => {
  const index = args.indexOf(name);
  if (index < 0 || index + 1 >= args.length) return fallback;
  const value = Number(args[index + 1]);
  if (!Number.isFinite(value)) return fallback;
  return Math.max(min, Math.min(max, Math.floor(value)));
};

const target = numberArg("--target", 10000, 1, 400000);
const batchSize = numberArg("--batch", 500, 50, 2000);
const dryRun = flag("--dry-run");
const withImages = flag("--images");

const SPARQL_PREFIXES = `PREFIX wdt: <http://www.wikidata.org/prop/direct/>
PREFIX wd: <http://www.wikidata.org/entity/>
PREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#>
PREFIX schema: <http://schema.org/>
PREFIX xsd: <http://www.w3.org/2001/XMLSchema#>
`;

function loadEnvFile() {
  try {
    const raw = readFileSync(new URL("../.env.local", import.meta.url), "utf8");
    for (const line of raw.split("\n")) {
      const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
      if (!match) continue;
      const key = match[1];
      const value = match[2].replace(/^["']|["']$/g, "");
      if (!(key in process.env)) process.env[key] = value;
    }
  } catch {
    // Sin .env.local se usan sólo las variables del entorno.
  }
}

function safeText(value) {
  return (value || "")
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isRecord(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

async function qleverQuery(query, attempt = 1) {
  const response = await fetch(QLEVER_ENDPOINT, {
    method: "POST",
    headers: {
      "Content-Type": "application/sparql-query",
      "Accept": "application/sparql-results+json",
      "User-Agent": "NOIRVAULT/7.0 bulk metadata importer (contact: repo owner)",
    },
    body: query,
    signal: AbortSignal.timeout(29000),
  });
  if ((response.status === 429 || response.status >= 500) && attempt <= 4) {
    const backoff = Math.min(60000, 2000 * 2 ** (attempt - 1));
    console.warn(`QLever respondió ${response.status}; reintentando en ${backoff / 1000}s (intento ${attempt}).`);
    await sleep(backoff);
    return qleverQuery(query, attempt + 1);
  }
  if (!response.ok) {
    const detail = (await response.text().catch(() => "")).replace(/\s+/g, " ").slice(0, 180);
    throw new Error(`QLever query failed: ${response.status}${detail ? " · " + detail : ""}`);
  }
  const payload = await response.json();
  if (!isRecord(payload) || !isRecord(payload.results) || !Array.isArray(payload.results.bindings)) {
    throw new Error("QLever devolvió un JSON SPARQL sin results.bindings válido.");
  }
  for (const row of payload.results.bindings) {
    if (!isRecord(row) || Object.values(row).some((term) => !isRecord(term) || typeof term.value !== "string")) {
      throw new Error("QLever devolvió una fila SPARQL con términos no válidos.");
    }
  }
  return payload;
}

function pageQuery(afterNum, limit = batchSize) {
  return SPARQL_PREFIXES + `
SELECT ?film ?filmLabel ?num WHERE {
  ?film wdt:P31 wd:Q11424 ;
        rdfs:label ?filmLabel .
  FILTER(LANG(?filmLabel) = "es")
  BIND(xsd:integer(STRAFTER(STR(?film), "entity/Q")) AS ?num)
  FILTER(?num > ${afterNum})
}
ORDER BY ?num
LIMIT ${limit}`;
}

function enrichQuery(ids) {
  return SPARQL_PREFIXES + `
SELECT ?film ?date ?desc ?genreLabel WHERE {
  VALUES ?film { ${ids.map((id) => "wd:" + id).join(" ")} }
  OPTIONAL { ?film wdt:P577 ?date. }
  OPTIONAL { ?film schema:description ?desc. FILTER(LANG(?desc) = "es") }
  OPTIONAL {
    ?film wdt:P136 ?genre.
    ?genre rdfs:label ?genreLabel.
    FILTER(LANG(?genreLabel) = "es" || LANG(?genreLabel) = "en")
  }
}`;
}

function imageQuery(ids) {
  return SPARQL_PREFIXES + `
SELECT ?film ?image WHERE {
  VALUES ?film { ${ids.map((id) => "wd:" + id).join(" ")} }
  OPTIONAL { ?film wdt:P18 ?image. }
}`;
}

async function fetchPage(afterNum, limit = batchSize) {
  const json = await qleverQuery(pageQuery(afterNum, limit));
  const bindings = json.results?.bindings || [];
  const byId = new Map();
  let lastBindingNum = afterNum;
  for (const binding of bindings) {
    const num = Number(binding.num?.value);
    if (Number.isFinite(num) && num > lastBindingNum) lastBindingNum = num;
    const qid = binding.film?.value?.split("/").pop();
    const title = safeText(binding.filmLabel?.value);
    if (!Number.isFinite(num) || !qid || !title || /^Q[0-9]+$/i.test(title)) continue;
    if (!byId.has(qid)) byId.set(qid, { num, title });
  }
  return { entries: [...byId.entries()], lastBindingNum, fetched: bindings.length };
}

async function fetchEnrichment(ids) {
  const meta = new Map();
  for (let i = 0; i < ids.length; i += 100) {
    const chunk = ids.slice(i, i + 100);
    const json = await qleverQuery(enrichQuery(chunk));
    for (const binding of json.results?.bindings || []) {
      const qid = binding.film?.value?.split("/").pop();
      if (!qid) continue;
      const entry = meta.get(qid) || { dates: [], descriptions: new Set(), genres: new Set() };
      if (binding.date?.value) entry.dates.push(binding.date.value);
      if (binding.desc?.value) entry.descriptions.add(safeText(binding.desc.value));
      if (binding.genreLabel?.value) {
        const genre = safeText(binding.genreLabel.value);
        if (genre && !/^Q[0-9]+$/i.test(genre)) entry.genres.add(genre);
      }
      meta.set(qid, entry);
    }
  }
  return meta;
}

const commonsFileTitle = (imageUrl) => {
  const marker = "/Special:FilePath/";
  const index = imageUrl.indexOf(marker);
  if (index < 0) return null;
  try {
    return "File:" + decodeURIComponent(imageUrl.slice(index + marker.length).split("?")[0]);
  } catch {
    return null;
  }
};

function reusableLicense(label) {
  return /\b(cc0|public domain|dominio público|cc by(?:-sa)? [1-4]\.[0-9])\b/i.test(label);
}

async function fetchCommonsImages(fileTitles) {
  const result = new Map();
  for (let i = 0; i < fileTitles.length; i += 50) {
    const params = new URLSearchParams({
      action: "query",
      format: "json",
      formatversion: "2",
      prop: "imageinfo",
      iiprop: "url|extmetadata",
      iiurlwidth: "500",
      titles: fileTitles.slice(i, i + 50).join("|"),
    });
    try {
      const response = await fetch(COMMONS_API + "?" + params.toString(), {
        headers: { "User-Agent": "NOIRVAULT/7.0 bulk metadata importer (contact: repo owner)" },
        signal: AbortSignal.timeout(20000),
      });
      if (response.ok) {
        const json = await response.json();
        for (const page of json.query?.pages || []) {
          const info = page.imageinfo?.[0];
          if (!info?.thumburl) continue;
          const license = safeText(info.extmetadata?.LicenseShortName?.value || "");
          if (!reusableLicense(license)) continue;
          const credit = safeText(info.extmetadata?.Artist?.value || "") || page.title;
          result.set(page.title, { url: info.thumburl, license, credit });
        }
      }
    } catch {
      // Un fallo de Commons no debe detener el lote: las fichas quedan sin póster.
    }
    await sleep(200);
  }
  return result;
}

async function fetchImages(entries) {
  const json = await qleverQuery(imageQuery(entries.map(([qid]) => qid)));
  const imagesByQid = new Map();
  for (const binding of json.results?.bindings || []) {
    const qid = binding.film?.value?.split("/").pop();
    const image = binding.image?.value;
    if (qid && image && !imagesByQid.has(qid)) imagesByQid.set(qid, image);
  }
  const fileTitles = [...imagesByQid.values()]
    .map((url) => commonsFileTitle(url))
    .filter(Boolean);
  const commons = await fetchCommonsImages(fileTitles);
  const byQid = new Map();
  for (const [qid, url] of imagesByQid) {
    const fileTitle = commonsFileTitle(url);
    const image = fileTitle ? commons.get(fileTitle) : null;
    if (image) byQid.set(qid, image);
  }
  return byQid;
}

function toRows(entries, meta, images, today) {
  const rows = [];
  for (const [qid, entry] of entries) {
    const info = meta.get(qid) || {};
    const dates = (info.dates || []).map((value) => value.slice(0, 10)).sort();
    const releaseDate = dates[0] || null;
    const genre = info.genres && info.genres.size ? [...info.genres].join(", ") : "Cine";
    if (/pornographic film|cine pornográfico/i.test(genre)) continue;
    const image = images.get(qid);
    rows.push({
      wikidata_id: qid,
      title: entry.title,
      synopsis: info.descriptions && info.descriptions.size ? [...info.descriptions][0] : null,
      genre,
      release_year: releaseDate ? Number(releaseDate.slice(0, 4)) || null : null,
      release_date: releaseDate,
      poster_url: image?.url || null,
      creator: "Información de Wikidata",
      license: image ? `Datos estructurados: CC0; imagen: ${image.license}` : "Datos estructurados: CC0",
      credit: image
        ? `Datos: Wikidata (${qid}); imagen: ${image.credit} — Wikimedia Commons`
        : `Datos: Wikidata (${qid})`,
      catalog_source: `https://www.wikidata.org/wiki/${qid}`,
      content_metadata: {
        catalog_provider: "wikidata",
        catalog_availability: releaseDate && releaseDate > today ? "upcoming" : "source_pending",
        rights_review: "metadata_only_pending_playback_rights",
      },
      published: true,
      status: "soon",
    });
  }
  return rows;
}

// Sólo inserta fichas nuevas: nunca actualiza filas existentes, para no
// sobrescribir evidencia de derechos ni decisiones de publicación hechas a mano.
async function insertNewRows(db, rows) {
  if (!rows.length) return 0;
  // Keep the URL/header size bounded even when --batch is set to 2,000.
  const existingIds = new Set();
  for (let i = 0; i < rows.length; i += 100) {
    const ids = rows.slice(i, i + 100).map((row) => row.wikidata_id);
    const { data: existing, error } = await db.from("movies")
      .select("wikidata_id")
      .in("wikidata_id", ids);
    if (error) throw error;
    for (const row of existing || []) existingIds.add(row.wikidata_id);
  }
  const fresh = rows.filter((row) => !existingIds.has(row.wikidata_id));
  if (!fresh.length) return 0;
  const inserted = await db.from("movies").insert(fresh);
  if (!inserted.error) return fresh.length;
  if (inserted.error.code !== "23505") throw inserted.error;
  let count = 0;
  for (const row of fresh) {
    const single = await db.from("movies").insert(row);
    if (!single.error) count += 1;
    else if (single.error.code !== "23505") throw single.error;
  }
  return count;
}

async function main() {
  loadEnvFile();
  console.info(`Importador Wikidata → catálogo NOIR VAULT · objetivo ${target} · lote ${batchSize}${dryRun ? " · DRY-RUN" : ""}${withImages ? " · con imágenes" : ""}`);

  let db = null;
  if (!dryRun) {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!url || !key) {
      throw new Error("Faltan NEXT_PUBLIC_SUPABASE_URL y SUPABASE_SECRET_KEY (o SUPABASE_SERVICE_ROLE_KEY) en .env.local. Usa --dry-run para probar sin base de datos.");
    }
    db = createClient(url, key, { auth: { persistSession: false } });
  }

  let state = { total_imported: 0, next_offset: 0 };
  if (db) {
    const seed = await db.from("catalog_import_state").upsert(
      { source: SCRIPT_STATE_SOURCE, next_offset: 0, completed: false, total_imported: 0 },
      { onConflict: "source", ignoreDuplicates: true },
    );
    if (seed.error) throw seed.error;
    const { data, error } = await db.from("catalog_import_state")
      .select("next_offset,completed,total_imported")
      .eq("source", SCRIPT_STATE_SOURCE)
      .maybeSingle();
    if (error) throw error;
    if (data) {
      state = data;
      // Reconcile the counter from the durable catalog after a prior run may
      // have inserted rows but failed before persisting its checkpoint.
      const { count, error: countError } = await db.from("movies")
        .select("wikidata_id", { count: "exact", head: true })
        .contains("content_metadata", { catalog_provider: "wikidata" });
      if (countError) throw countError;
      const actualTotal = Number(count) || 0;
      const storedTotal = Number(state.total_imported) || 0;
      if (actualTotal !== storedTotal) {
        const reconciled = await db.from("catalog_import_state")
          .update({ total_imported: actualTotal, updated_at: new Date().toISOString() })
          .eq("source", SCRIPT_STATE_SOURCE)
          .eq("total_imported", storedTotal)
          .select("source")
          .maybeSingle();
        if (reconciled.error) throw reconciled.error;
        if (!reconciled.data) throw new Error("El contador del catálogo cambió durante la reconciliación; vuelve a ejecutar el importador.");
        state = { ...state, total_imported: actualTotal };
      }
    }
  }

  if (state.total_imported >= target) {
    console.info(`Objetivo alcanzado: ${state.total_imported} fichas importadas en ejecuciones previas. Nada por hacer.`);
    return;
  }

  let imported = 0;
  let afterNum = Number(state.next_offset) || 0;
  const today = new Date().toISOString().slice(0, 10);
  const startedAt = Date.now();

  while (state.total_imported + imported < target) {
    const remaining = target - state.total_imported - imported;
    if (remaining <= 0) break;
    const { entries, lastBindingNum, fetched } = await fetchPage(afterNum, Math.min(batchSize, remaining));
    if (!fetched) {
      console.info("Wikidata ya no devuelve más películas con etiqueta en español. Fin.");
      break;
    }

    const meta = await fetchEnrichment(entries.map(([qid]) => qid));
    const images = withImages && entries.length ? await fetchImages(entries) : new Map();
    const rows = toRows(entries, meta, images, today);

    if (db) {
      imported += await insertNewRows(db, rows);
    } else {
      imported += rows.length;
    }

    afterNum = lastBindingNum;
    if (db) {
      const updated = await db.from("catalog_import_state").update({
        next_offset: afterNum,
        total_imported: state.total_imported + imported,
        updated_at: new Date().toISOString(),
      }).eq("source", SCRIPT_STATE_SOURCE);
      if (updated.error) throw updated.error;
    }

    console.info(`Página OK · candidatas ${entries.length} · nuevas ${rows.length} · progreso ${state.total_imported + imported}/${target} · hasta Q${afterNum}`);
    if (dryRun) {
      console.info(JSON.stringify(rows.slice(0, 2), null, 2));
      break;
    }
  }

  const minutes = ((Date.now() - startedAt) / 60000).toFixed(1);
  console.info(`Terminado · ${imported} fichas nuevas en ${minutes} min · total acumulado ${state.total_imported + imported}.`);
}

main().catch((error) => {
  console.error("Importación fallida:", error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
