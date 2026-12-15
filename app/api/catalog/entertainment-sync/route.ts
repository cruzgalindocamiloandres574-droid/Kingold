import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { buildWikidataSectionQuery, type WikidataSection } from "@/lib/wikidata-section-import";
import { parseWikidataBindings } from "@/lib/wikidata-import-response";
import { filterWikidataRowsWithoutTitleConflicts } from "@/lib/catalog-import-dedupe";
import { isSameOriginWrite } from "@/lib/same-origin-write";
import { createCatalogImportLockUntil, isCatalogImportLockActive } from "@/lib/catalog-import-lock";

export const runtime = "nodejs";
export const maxDuration = 60;

const BATCH_SIZE = 20;
const PRIMARY_ENDPOINT = "https://query-next.wikidata.org/sparql";
const FALLBACK_ENDPOINT = "https://query.wikidata.org/sparql";

async function fetchSectionPage(query: string): Promise<Response> {
  const endpoints = [
    { url: PRIMARY_ENDPOINT, timeout: "20s", ms: 24_000 },
    { url: FALLBACK_ENDPOINT, timeout: "8s", ms: 11_000 },
  ];
  let lastError: Error | null = null;
  let validEmptyResponses = 0;
  let lastValidEmptyResponse: Response | null = null;
  for (const endpoint of endpoints) {
    try {
      const response = await fetch(endpoint.url + "?timeout=" + endpoint.timeout, {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
          "Accept": "application/sparql-results+json",
          "User-Agent": "NOIRVAULT/7.0 (open anime and manga metadata importer)",
        },
        body: new URLSearchParams({ query }),
        cache: "no-store",
        signal: AbortSignal.timeout(endpoint.ms),
      });
      if (response.ok) {
        const check = await response.clone().json().catch(() => null) as
          | { results?: { bindings?: unknown[] } }
          | null;
        if (Array.isArray(check?.results?.bindings)) {
          if (check.results.bindings.length > 0) return response;
          // Only treat a page as terminal after both independent endpoints
          // agree that this offset has no more results.
          validEmptyResponses += 1;
          lastValidEmptyResponse = response;
          lastError = new Error("Wikidata devolvió una página vacía; se comprobará con la fuente alternativa.");
          continue;
        }
        lastError = new Error("Wikidata devolvió una respuesta SPARQL inválida; se probará la fuente alternativa.");
        continue;
      }
      const detail = (await response.text().catch(() => "")).replace(/\s+/g, " ").slice(0, 140);
      lastError = new Error("Wikidata respondió HTTP " + response.status + (detail ? ": " + detail : ""));
      if (![500, 502, 503, 504].includes(response.status)) throw lastError;
    } catch (error) {
      lastError = error instanceof Error ? error : new Error("Error de conexión con Wikidata.");
    }
  }
  if (validEmptyResponses === endpoints.length && lastValidEmptyResponse) {
    return lastValidEmptyResponse;
  }
  throw lastError || new Error("Las fuentes de Wikidata no están disponibles.");
}

export async function POST(request: NextRequest) {
  const db = await createClient();
  const { data: { user }, error: authError } = await db.auth.getUser();
  if (!user || authError) {
    return NextResponse.json({ error: "Debes iniciar sesión con una cuenta administradora." }, { status: 401 });
  }
  const { data: profile, error: profileError } = await db
    .from("profiles").select("role").eq("id", user.id).maybeSingle();
  if (profileError || profile?.role !== "admin") {
    return NextResponse.json({ error: "Esta acción requiere una cuenta administradora." }, { status: 403 });
  }
  if (!isSameOriginWrite(request.headers.get("origin"), request.url)) {
    return NextResponse.json({ error: "La importación solo acepta solicitudes del mismo origen." }, { status: 403 });
  }

  const requested = request.nextUrl.searchParams.get("section");
  if (requested !== "anime" && requested !== "manga" && requested !== "series" && requested !== "podcast" && requested !== "concert") {
    return NextResponse.json({ error: "La sección debe ser anime, manga, series, podcast o concert." }, { status: 400 });
  }
  const section: WikidataSection = requested;
  const source = "wikidata-" + section;

  try {
    const seed = await db.from("catalog_import_state").upsert(
      { source, next_offset: 0, completed: false, total_imported: 0 },
      { onConflict: "source", ignoreDuplicates: true },
    );
    if (seed.error) throw seed.error;

    const stateResult = await db.from("catalog_import_state")
      .select("next_offset,completed,total_imported,updated_at")
      .eq("source", source).maybeSingle();
    if (stateResult.error) throw stateResult.error;
    const state = stateResult.data;
    if (!state) throw new Error("No existe el checkpoint de importación.");

    const offset = Number(state.next_offset);
    if (!Number.isSafeInteger(offset) || offset < 0) throw new Error("El checkpoint guardado no es válido.");
    if (state.completed) {
      return NextResponse.json({ section, complete: true, importedSoFar: state.total_imported });
    }
    if (isCatalogImportLockActive(state.updated_at)) {
      return NextResponse.json(
        { error: "Ya hay una importación de " + section + " en curso. Espera unos segundos.", code: "import-in-progress" },
        { status: 409, headers: { "Retry-After": "15" } },
      );
    }

    const lockUntil = createCatalogImportLockUntil();
    let claim = db.from("catalog_import_state").update({ updated_at: lockUntil })
      .eq("source", source).eq("next_offset", offset).eq("completed", false);
    claim = state.updated_at == null ? claim.is("updated_at", null) : claim.eq("updated_at", state.updated_at);
    const claimed = await claim.select("source").maybeSingle();
    if (claimed.error) throw claimed.error;
    if (!claimed.data) {
      return NextResponse.json(
        { error: "Otra solicitud reservó este lote. Actualiza el panel e inténtalo de nuevo.", code: "import-in-progress" },
        { status: 409, headers: { "Retry-After": "15" } },
      );
    }

    let checkpointCommitted = false;
    try {
      const response = await fetchSectionPage(buildWikidataSectionQuery(section, offset, BATCH_SIZE));
      const parsed = parseWikidataBindings(await response.json());
      if (parsed.fetchedCount === 0) {
        // Both Wikidata endpoints returned a valid empty page at this offset:
        // the catalogue is exhausted, including exact multiples of 20.
        const count = await db.from("movies").select("id", { count: "exact", head: true })
          .contains("content_metadata", { catalog_provider: source });
        if (count.error) throw count.error;
        const importedSoFar = count.count || 0;
        const completed = await db.from("catalog_import_state").update({
          completed: true,
          total_imported: importedSoFar,
          updated_at: new Date().toISOString(),
        })
          .eq("source", source).eq("next_offset", offset).eq("completed", false)
          .eq("updated_at", lockUntil).select("source").maybeSingle();
        if (completed.error) throw completed.error;
        if (!completed.data) throw new Error("El checkpoint cambió al cerrar la importación; actualiza el panel.");
        checkpointCommitted = true;
        return NextResponse.json({
          section,
          fetchedThisBatch: 0,
          importedThisBatch: 0,
          importedSoFar,
          nextOffset: offset,
          complete: true,
          playback: "Solo metadatos; no se importaron archivos ni enlaces de reproducción.",
        });
      }

      const qids = parsed.bindings.map((item) => item.film.value.split("/").pop() || "");
      const existing = qids.length
        ? await db.from("movies").select("wikidata_id,title").in("wikidata_id", qids)
        : { data: [], error: null };
      if (existing.error) throw existing.error;
      const existingQids = new Set((existing.data || []).map((row) => row.wikidata_id));
      const newBindings = parsed.bindings.filter((item) => {
        const qid = item.film.value.split("/").pop() || "";
        return /^Q[1-9][0-9]*$/i.test(qid) && !existingQids.has(qid);
      });

      const candidates = newBindings.flatMap((item) => {
        const qid = item.film.value.split("/").pop() || "";
        const title = item.filmLabel.value.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
        if (!title || /^Q[0-9]+$/i.test(title)) return [];
        const releaseDate = item.releaseDate?.value?.slice(0, 10) || null;
        return [{
          wikidata_id: qid,
          title,
          synopsis: item.filmDescription?.value?.slice(0, 4000) || null,
          genre: item.genres?.value?.slice(0, 120) || (section === "anime" ? "Anime" : section === "manga" ? "Manga" : section === "series" ? "Series" : section === "podcast" ? "Podcast" : "Película de concierto"),
          release_year: releaseDate ? Number(releaseDate.slice(0, 4)) || null : null,
          release_date: releaseDate,
          content_type: section,
          creator: "Datos estructurados de Wikidata",
          license: "Datos estructurados CC0 · sin licencia de medios",
          credit: "Wikidata · " + qid,
          catalog_source: "https://www.wikidata.org/wiki/" + qid,
          poster_url: null,
          published: true,
          status: "soon",
          requires_premium: false,
          content_metadata: {
            catalog_provider: source,
            metadata_license: "CC0",
            metadata_source: "https://www.wikidata.org/wiki/" + qid,
            catalog_availability: "source_pending",
            playback_state: "metadata_only_no_media",
            commercial_reuse_permitted: false,
            rights_review_note: "Solo metadatos CC0. No se ha verificado ni autorizado la reproducción de episodios, capítulos, traducciones, imágenes o archivos multimedia.",
          },
        }];
      });

      const titles = candidates.length
        ? await db.from("movies").select("title,wikidata_id").in("title", [...new Set(candidates.map((row) => row.title))])
        : { data: [], error: null };
      if (titles.error) throw titles.error;
      const safeRows = filterWikidataRowsWithoutTitleConflicts(candidates, titles.data || []);
      let insertedCount = 0;
      if (safeRows.length) {
        // QID is the stable provider identity. Ignore a record that another
        // request may have inserted after the preflight lookup, rather than
        // failing the entire page and leaving its checkpoint stuck.
        const inserted = await db.from("movies")
          .upsert(safeRows, { onConflict: "wikidata_id", ignoreDuplicates: true })
          .select("id");
        if (inserted.error) throw inserted.error;
        insertedCount = inserted.data?.length || 0;
      }

      const count = await db.from("movies").select("id", { count: "exact", head: true })
        .contains("content_metadata", { catalog_provider: source });
      if (count.error) throw count.error;
      const importedSoFar = count.count || 0;
      const nextOffset = offset + parsed.fetchedCount;
      const complete = parsed.fetchedCount < BATCH_SIZE;
      const updated = await db.from("catalog_import_state").update({
        next_offset: nextOffset,
        completed: complete,
        total_imported: importedSoFar,
        updated_at: new Date().toISOString(),
      })
        .eq("source", source).eq("next_offset", offset).eq("completed", false)
        .eq("updated_at", lockUntil).select("source").maybeSingle();
      if (updated.error) throw updated.error;
      if (!updated.data) throw new Error("El checkpoint cambió durante la importación; vuelve a actualizar el panel.");

      checkpointCommitted = true;
      return NextResponse.json({
        section,
        source: "Wikidata CC0",
        fetchedThisBatch: parsed.fetchedCount,
        importedThisBatch: insertedCount,
        skippedExistingOrConflicting: parsed.bindings.length - insertedCount,
        importedSoFar,
        nextOffset,
        complete,
        playback: "No se importan archivos, episodios, capítulos ni enlaces de reproducción. Todos los registros quedan en preparación.",
      });
    } finally {
      if (!checkpointCommitted) {
        const released = await db.from("catalog_import_state").update({ updated_at: new Date().toISOString() })
          .eq("source", source).eq("updated_at", lockUntil);
        if (released.error) console.error("[entertainment-sync] lease release failed", released.error);
      }
    }
  } catch (error) {
    const record = error !== null && typeof error === "object"
      ? error as Record<string, unknown>
      : {};
    const clean = (value: unknown) => typeof value === "string"
      ? value.replace(/[\\u0000-\\u001f\\u007f]/g, " ").replace(/\\s+/g, " ").trim().slice(0, 220)
      : "";
    const message = clean(error instanceof Error ? error.message : record.message)
      || "Error no identificado en la importación.";
    const details = clean(record.details);
    const hint = clean(record.hint);
    const code = typeof record.code === "string" && /^[A-Za-z0-9_.-]{1,64}$/.test(record.code)
      ? record.code
      : undefined;
    const diagnostic = [message, details, hint].filter(Boolean).join(" · ").slice(0, 520);
    console.error("[entertainment-sync] import failed", {
      section,
      errorName: error instanceof Error ? error.name : "ProviderOrDatabaseError",
      ...(code ? { code } : {}),
      diagnostic,
    });
    return NextResponse.json({
      error: "No se pudo completar la importación de " + section + ".",
      detail: diagnostic,
      ...(code ? { code } : {}),
    }, { status: 502 });
  }
}
