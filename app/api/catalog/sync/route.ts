import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { createClient as createSessionClient } from "@/lib/supabase/server";
import { assertLibriVoxPageHasImportableEntries, formatLibriVoxHttpError, isCurrentLibriVoxCheckpoint, isValidLibriVoxRecoveryTarget, LIBRIVOX_IMPORT_BATCH_SIZE, LIBRIVOX_PENDING_CATALOG_STATUS, LIBRIVOX_PENDING_CATALOG_AVAILABILITY, parseLibriVoxBooks, parseLibriVoxOffsetOverride, parseLibriVoxRetryAfter } from "@/lib/librivox-import-response";
import { LIBRIVOX_AUDIO_TRACK_BATCH_SIZE, parseLibriVoxAudioTracks } from "@/lib/librivox-audiotracks";
import { filterNewLibriVoxRows, filterWikidataRowsWithoutTitleConflicts } from "@/lib/catalog-import-dedupe";
import { parseWikidataBindings } from "@/lib/wikidata-import-response";
import { buildWikidataFilmsQuery } from "@/lib/wikidata-sparql";
import { parseCommonsImageResponse } from "@/lib/commons-image-response";
import { buildWikidataImageMetadata } from "@/lib/wikidata-image-metadata";
import { isCatalogSyncMethodAllowed, usesAdminSessionForManualCatalogSync } from "@/lib/catalog-sync-method";
import { summarizeCatalogSyncError } from "@/lib/catalog-sync-error";
import { isSameOriginWrite } from "@/lib/same-origin-write";
import { createCatalogImportLockUntil, isCatalogImportLockActive } from "@/lib/catalog-import-lock";
import { isValidWikidataRecoveryTarget, parseWikidataOffsetOverride, WIKIDATA_IMPORT_BATCH_SIZE } from "@/lib/wikidata-import-offset";

export const runtime = "nodejs";
export const maxDuration = 60;

const WIKIDATA_ENDPOINT = "https://query-next.wikidata.org/sparql"; // Wikidata Query Service v2 (QLever), available to all users since 2026-11-23.
const COMMONS_API = "https://commons.wikimedia.org/w/api.php";
const BATCH_SIZE = WIKIDATA_IMPORT_BATCH_SIZE;
const SOURCE = "wikidata";

const LEGACY_WIKIDATA_ENDPOINT = "https://query.wikidata.org/sparql";

// WDQS v2 (QLever) remains primary. Wikidata keeps v1 available through
// June 2027, so use it as a temporary fallback for upstream 5xx/timeouts and
// suspicious empty pages. A valid-but-empty JSON page can still be an upstream
// indexing/query issue; it must not silently complete a large catalogue import.
// Do not retry 429 responses; respect the provider's rate limits.
async function fetchWikidataResponse(sparql: string): Promise<Response> {
  const endpoints = [
    // QLever supports up to 60 seconds; give the simpler query enough room
    // without consuming the whole 60-second serverless execution budget.
    { name: "v2", url: WIKIDATA_ENDPOINT, timeout: "25s", abortTimeoutMs: 29_000 },
    // Keep the legacy fallback short: it is transitional and has recently
    // returned HTTP 500 for the older, more complex query.
    { name: "v1-fallback", url: LEGACY_WIKIDATA_ENDPOINT, timeout: "10s", abortTimeoutMs: 13_000 },
  ] as const;

  let lastError: unknown = null;
  let validEmptyResponses = 0;
  let lastValidEmptyResponse: Response | null = null;
  for (let index = 0; index < endpoints.length; index += 1) {
    const endpoint = endpoints[index];
    let response: Response;
    try {
      response = await fetch(endpoint.url + "?timeout=" + endpoint.timeout, {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
          "Accept": "application/sparql-results+json",
          "User-Agent": "NOIRVAULT/7.0 (open movie metadata importer)",
        },
        body: new URLSearchParams({ query: sparql }),
        cache: "no-store",
        signal: AbortSignal.timeout(endpoint.abortTimeoutMs),
      });
    } catch (error) {
      lastError = error;
      if (index === 0) {
        console.warn("[catalog-sync:wikidata] primary endpoint failed; trying temporary legacy fallback", {
          endpoint: endpoint.name,
          errorName: error instanceof Error ? error.name : "UnknownError",
        });
        continue;
      }
      throw error;
    }

    if (response.ok) {
      const probe = await response.clone().json().catch(() => null) as
        | { results?: { bindings?: unknown[] } }
        | null;
      if (Array.isArray(probe?.results?.bindings)) {
        if (probe.results.bindings.length === 0) {
          validEmptyResponses += 1;
          lastValidEmptyResponse = response;
          lastError = new Error("Wikidata " + endpoint.name + " devolvió una página SPARQL vacía.");
          console.warn("[catalog-sync:wikidata] endpoint returned a valid empty page; checking the independent fallback", {
            endpoint: endpoint.name,
          });
          continue;
        }
        if (index > 0) {
          console.warn("[catalog-sync:wikidata] legacy fallback succeeded", { endpoint: endpoint.name });
        }
        return response;
      }
      lastError = new Error("Wikidata " + endpoint.name + " devolvió una respuesta SPARQL inválida.");
      continue;
    }

    const responseDetail = (await response.text().catch(() => "")).replace(/\s+/g, " ").slice(0, 180);
    const failure = new Error(
      "Wikidata " + endpoint.name + " query failed: " + response.status +
      (responseDetail ? " · " + responseDetail : ""),
    );
    if (index === 0 && [500, 502, 503, 504].includes(response.status)) {
      lastError = failure;
      console.warn("[catalog-sync:wikidata] primary endpoint returned a temporary server error; trying legacy fallback", {
        status: response.status,
      });
      continue;
    }
    throw failure;
  }

  if (validEmptyResponses === endpoints.length && lastValidEmptyResponse) {
    return lastValidEmptyResponse;
  }
  throw lastError instanceof Error ? lastError : new Error("Wikidata endpoints are temporarily unavailable.");
}


type Binding = { value: string; "xml:lang"?: string };
type WikidataFilm = {
  film: Binding;
  filmLabel: Binding;
  filmDescription?: Binding;
  releaseDate?: Binding;
  genres?: Binding;
  imageSample?: Binding;
};

function safeText(value: unknown) {
  const text = typeof value === "string" ? value : "";
  return text
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();
}

function commonsFileTitle(imageUrl: string) {
  const marker = "/Special:FilePath/";
  const index = imageUrl.indexOf(marker);
  if (index < 0) return null;
  try {
    return "File:" + decodeURIComponent(imageUrl.slice(index + marker.length).split("?")[0]);
  } catch {
    return null;
  }
}

async function fetchCommonsImages(titles: string[]) {
  const empty = new Map<string, { url: string; license: string; credit: string }>();
  if (!titles.length) return empty;

  const params = new URLSearchParams({
    action: "query",
    format: "json",
    formatversion: "2",
    prop: "imageinfo",
    iiprop: "url|extmetadata",
    iiurlwidth: "500",
    titles: titles.join("|"),
  });

  try {
    const response = await fetch(COMMONS_API + "?" + params.toString(), {
      headers: { "User-Agent": "NOIRVAULT/7.0 (open movie metadata importer)" },
      cache: "no-store",
      // Wikimedia images are optional metadata; do not let this lookup consume
      // most of the route's execution budget or stall the catalog import.
      signal: AbortSignal.timeout(8_000),
    });
    if (!response.ok) {
      console.warn("[catalog-sync:commons] image lookup returned an HTTP error", {
        status: response.status,
      });
      return empty;
    }

    const payload: unknown = await response.json();
    return parseCommonsImageResponse(payload);
  } catch (error) {
    // A poster is helpful, but a Commons timeout or malformed response must
    // never prevent otherwise valid Wikidata metadata from being imported.
    console.warn("[catalog-sync:commons] optional image lookup failed", {
      errorName: error instanceof Error ? error.name : "UnknownError",
    });
    return empty;
  }
}


const LIBRIVOX_SOURCE = "librivox";




async function runCatalogSync(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  const authorization = request.headers.get("authorization");
  const cronAuthorized = Boolean(secret && authorization === `Bearer ${secret}`);

  let adminAuthorized = false;
  let adminSessionClient: Awaited<ReturnType<typeof createSessionClient>> | null = null;
  if (!cronAuthorized) {
    try {
      adminSessionClient = await createSessionClient();
      const { data: { user }, error: authError } = await adminSessionClient.auth.getUser();
      if (user && !authError) {
        const { data: profile, error: profileError } = await adminSessionClient
          .from("profiles")
          .select("role")
          .eq("id", user.id)
          .maybeSingle();
        adminAuthorized = !profileError && profile?.role === "admin";
      }
    } catch {
      adminAuthorized = false;
      adminSessionClient = null;
    }
  }

  if (!cronAuthorized && !adminAuthorized) {
    return NextResponse.json({ error: "Debes iniciar sesión con una cuenta administradora." }, { status: 401 });
  }

  if (!isCatalogSyncMethodAllowed(request.method, cronAuthorized, adminAuthorized)) {
    return NextResponse.json(
      {
        error: cronAuthorized
          ? "El cron solo puede ejecutar la sincronización mediante GET."
          : "Las sincronizaciones manuales requieren POST con sesión administradora.",
      },
      { status: 405, headers: { Allow: cronAuthorized ? "GET" : "POST" } },
    );
  }

  if (adminAuthorized && request.method === "POST" && !isSameOriginWrite(request.headers.get("origin"), request.url)) {
    return NextResponse.json(
      { error: "La sincronización manual solo acepta solicitudes del mismo origen." },
      { status: 403, headers: { "Cache-Control": "no-store" } },
    );
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
  const useAdminSession = usesAdminSessionForManualCatalogSync(
    request.method,
    cronAuthorized,
    adminAuthorized,
  );
  if (!url) {
    return NextResponse.json({ error: "Falta la URL de Supabase" }, { status: 503 });
  }
  if (!cronAuthorized && (!adminAuthorized || !adminSessionClient)) {
    return NextResponse.json({ error: "La sesión administradora no está disponible. Vuelve a iniciar sesión." }, { status: 401 });
  }
  // A verified manual admin POST uses its own JWT and RLS policies; only cron
  // needs a private server credential. Never fall back from a user session to
  // service_role for a manual request.
  if (!useAdminSession && !serviceKey) {
    return NextResponse.json(
      { error: "La sincronización programada requiere una credencial privada del servidor (SUPABASE_SECRET_KEY o SUPABASE_SERVICE_ROLE_KEY)." },
      { status: 503 },
    );
  }

  let importSource: "wikidata" | "librivox" | "librivox-tracks" = SOURCE;

  try {
    // Manual writes are constrained by the administrator's RLS session.
    // Scheduled imports use the isolated server-only service key.
    const db = useAdminSession
      ? adminSessionClient!
      : createClient(url, serviceKey!, { auth: { persistSession: false } });
    const importLibriVox = async () => {
      const requestUrl = new URL(request.url);
      const isAuthorizedAdminPost = request.method === "POST" && adminAuthorized;
      const offsetOverride = parseLibriVoxOffsetOverride(
        requestUrl.searchParams.get("offset"),
        isAuthorizedAdminPost,
      );
      const expectedOffsetOverride = parseLibriVoxOffsetOverride(
        requestUrl.searchParams.get("expected_offset"),
        isAuthorizedAdminPost,
      );
      if (!offsetOverride.ok || !expectedOffsetOverride.ok) {
        const invalid = offsetOverride.ok
          ? expectedOffsetOverride
          : offsetOverride;
        const forbidden = !invalid.ok && invalid.reason === "admin-post-required";
        return NextResponse.json(
          {
            error: forbidden
              ? "La recuperación manual del cursor requiere una sesión administradora y una solicitud POST."
              : "Los offsets de recuperación deben ser enteros seguros no negativos.",
          },
          { status: forbidden ? 403 : 400 },
        );
      }
      const hasOffsetOverride = offsetOverride.offset !== null;
      const hasExpectedOffset = expectedOffsetOverride.offset !== null;
      if (hasOffsetOverride !== hasExpectedOffset) {
        return NextResponse.json(
          { error: "La recuperación debe incluir el offset de destino y el checkpoint esperado." },
          { status: 400 },
        );
      }
      if (
        hasOffsetOverride &&
        !isValidLibriVoxRecoveryTarget(offsetOverride.offset!, expectedOffsetOverride.offset!)
      ) {
        return NextResponse.json(
          { error: "La recuperación solo puede saltar una página de LibriVox." },
          { status: 400 },
        );
      }

      const seed = await db.from("catalog_import_state").upsert(
        { source: LIBRIVOX_SOURCE, next_offset: 0, completed: false, total_imported: 0 },
        { onConflict: "source", ignoreDuplicates: true }
      );
      if (seed.error) throw seed.error;
      const stateResult = await db.from("catalog_import_state")
        .select("next_offset,completed,total_imported,updated_at")
        .eq("source", LIBRIVOX_SOURCE).maybeSingle();
      if (stateResult.error) throw stateResult.error;
      const state = stateResult.data;
      if (!state) throw new Error("LibriVox import state missing");
      const checkpointOffset = Math.max(0, Number(state.next_offset) || 0);
      const observedTotal = Number(state.total_imported) || 0;
      if (
        offsetOverride.offset !== null &&
        !isCurrentLibriVoxCheckpoint(checkpointOffset, Boolean(state.completed), expectedOffsetOverride.offset!)
      ) {
        return NextResponse.json(
          {
            error: "El checkpoint de LibriVox cambió o la importación ya terminó. Actualiza el panel antes de intentar otra recuperación.",
            code: "stale-checkpoint",
            currentOffset: checkpointOffset,
            complete: Boolean(state.completed),
          },
          { status: 409 },
        );
      }
      if (state.completed) {
        return NextResponse.json({ source: "LibriVox", complete: true, importedSoFar: state.total_imported });
      }
      if (isCatalogImportLockActive(state.updated_at)) {
        return NextResponse.json(
          { error: "Ya hay una sincronización de LibriVox en curso. Inténtalo de nuevo cuando termine.", code: "import-in-progress" },
          { status: 409, headers: { "Retry-After": "15" } },
        );
      }

      const lockUntil = createCatalogImportLockUntil();
      let claimQuery = db.from("catalog_import_state")
        .update({ updated_at: lockUntil })
        .eq("source", LIBRIVOX_SOURCE)
        .eq("next_offset", checkpointOffset)
        .eq("completed", false);
      claimQuery = state.updated_at == null
        ? claimQuery.is("updated_at", null)
        : claimQuery.eq("updated_at", state.updated_at);
      const claimed = await claimQuery.select("source").maybeSingle();
      if (claimed.error) throw claimed.error;
      if (!claimed.data) {
        return NextResponse.json(
          { error: "Otra sincronización de LibriVox reservó este lote. Actualiza el panel e inténtalo de nuevo.", code: "import-in-progress" },
          { status: 409, headers: { "Retry-After": "15" } },
        );
      }

      let checkpointCommitted = false;
      let offset = checkpointOffset;
      try {
        if (offsetOverride.offset !== null) {
          const transition = await db.from("catalog_import_state")
            .update({ next_offset: offsetOverride.offset })
            .eq("source", LIBRIVOX_SOURCE)
            .eq("next_offset", checkpointOffset)
            .eq("completed", false)
            .eq("updated_at", lockUntil)
            .select("source")
            .maybeSingle();
          if (transition.error) throw transition.error;
          if (!transition.data) {
            return NextResponse.json(
              { error: "El checkpoint de LibriVox cambió durante la recuperación. Actualiza el panel.", code: "stale-checkpoint" },
              { status: 409 },
            );
          }
          // Persist the confirmed skip before fetching. A second blocked page
          // can then be recovered against this newly durable checkpoint.
          offset = offsetOverride.offset;
        }

      console.info("[catalog-sync:librivox] batch started", {
        offset,
        previousTotal: Number(state.total_imported) || 0,
        at: new Date().toISOString(),
      });
      const query = new URLSearchParams({
        format: "json",
        coverart: "1",
        fields: "{id,title,description,language,copyright_year,num_sections,url_rss,url_zip_file,url_librivox,totaltime,totaltimesecs,authors,coverart_jpg,coverart_thumbnail}",
        limit: String(LIBRIVOX_IMPORT_BATCH_SIZE),
        offset: String(offset),
        sort_order: "asc",
      });
      const apiUrl = "https://librivox.org/api/feed/audiobooks/?" + query.toString();
      const fetchPage = () => fetch(apiUrl, {
        headers: { "User-Agent": "NOIRVAULT/7.0 audiobook catalog importer" },
        cache: "no-store",
        signal: AbortSignal.timeout(35000),
      });
      let response = await fetchPage();
      if (response.status === 429) {
        const retryAfterSeconds = parseLibriVoxRetryAfter(response.headers.get("retry-after"));
        if (retryAfterSeconds <= 8) {
          // LibriVox is volunteer-run. Honour its rate-limit hint and make
          // exactly one bounded retry without advancing the import cursor.
          await new Promise((resolve) => setTimeout(resolve, retryAfterSeconds * 1000));
          response = await fetchPage();
        }
      }
      const responseText = await response.text();
      if (response.status === 429) {
        const retryAfterSeconds = parseLibriVoxRetryAfter(response.headers.get("retry-after"));
        console.warn("[catalog-sync:librivox] provider rate limited the request; checkpoint retained", {
          offset,
          retryAfterSeconds,
        });
        return NextResponse.json({
          error: "LibriVox pidió espaciar las consultas. El cursor se conservó; vuelve a intentar en aproximadamente " + retryAfterSeconds + " segundos.",
          detail: formatLibriVoxHttpError(response.status, responseText),
          retryAfterSeconds,
          offset,
        }, {
          status: 429,
          headers: {
            "Retry-After": String(retryAfterSeconds),
            "Cache-Control": "no-store",
          },
        });
      }
      if (response.status === 404) {
        // LibriVox documents this exact 404 body as the end-of-catalog result.
        // Treat only that response as successful completion; unrelated 404s
        // remain errors and never move the provider checkpoint.
        const endOfCatalog = (() => {
          try {
            const payload = JSON.parse(responseText) as { error?: unknown };
            return typeof payload.error === "string"
              && payload.error.trim().toLowerCase() === "audiobooks could not be found";
          } catch {
            return false;
          }
        })();
        if (endOfCatalog) {
          const count = await db.from("movies")
            .select("id", { count: "exact", head: true })
            .eq("content_metadata->>catalog_provider", LIBRIVOX_SOURCE);
          if (count.error) throw count.error;
          const total = count.count || 0;
          const completed = await db.from("catalog_import_state").update({
            completed: true,
            total_imported: total,
            updated_at: new Date().toISOString(),
          })
            .eq("source", LIBRIVOX_SOURCE)
            .eq("next_offset", offset)
            .eq("completed", false)
            .eq("total_imported", observedTotal)
            .eq("updated_at", lockUntil)
            .select("source")
            .maybeSingle();
          if (completed.error) throw completed.error;
          if (!completed.data) {
            return NextResponse.json(
              {
                error: "El checkpoint de LibriVox cambió al confirmar el final del catálogo. Actualiza el panel.",
                code: "stale-checkpoint",
                importedSoFar: total,
              },
              { status: 409 },
            );
          }
          checkpointCommitted = true;
          return NextResponse.json({
            source: "LibriVox",
            complete: true,
            importedSoFar: total,
            nextOffset: offset,
            message: "LibriVox confirmó que no quedan más audiolibros en el catálogo.",
          });
        }
      }
      if (!response.ok) {
        throw new Error(formatLibriVoxHttpError(response.status, responseText));
      }
      const page = parseLibriVoxBooks(responseText);
      const books = page.books;
      if (page.skippedInvalidCount > 0) {
        console.warn("[catalog-sync:librivox] skipped malformed provider entries", {
          offset,
          skipped: page.skippedInvalidCount,
          fetched: page.fetchedCount,
        });
      }
      const cleanUrl = (value: unknown, host: string) => {
        if (typeof value !== "string") return null;
        try {
          const parsed = new URL(value);
          return parsed.protocol === "https:" && (parsed.hostname === host || parsed.hostname.endsWith("." + host)) ? parsed.toString() : null;
        } catch { return null; }
      };
      const entries = books.flatMap((book: Record<string, unknown>) => {
        const id = String(book.id || "").trim();
        const page = cleanUrl(book.url_librivox, "librivox.org");
        const title = safeText(String(book.title || ""));
        if (!id || !page || !title) return [];
        const authors = Array.isArray(book.authors)
          ? book.authors.flatMap((author: unknown) => {
            if (!author || typeof author !== "object" || Array.isArray(author)) return [];
            const item = author as Record<string, unknown>;
            const name = safeText([item.first_name, item.last_name].filter(Boolean).map(String).join(" "));
            return name ? [name] : [];
          }).join(", ")
          : "";
        const language = safeText(String(book.language || ""));
        const languageMap: Record<string, string> = {
          English: "en", Spanish: "es", French: "fr", German: "de", Italian: "it",
          Portuguese: "pt", Japanese: "ja", Russian: "ru", Dutch: "nl", Danish: "da",
          Swedish: "sv", Norwegian: "no", Finnish: "fi", Latin: "la", Greek: "el",
          Chinese: "zh", Arabic: "ar", Polish: "pl", Czech: "cs", Hungarian: "hu",
          Turkish: "tr", Esperanto: "eo", Multilingual: "mul",
        };
        const bookLanguage = languageMap[language] || "";
        const seconds = Number(book.totaltimesecs) || 0;

         return [{
          title,
          synopsis: safeText(String(book.description || "")) || "Audiolibro grabado por voluntarios de LibriVox.",
          genre: "Literatura",
          release_year: Number(book.copyright_year) || null,
          duration: safeText(String(book.totaltime || "")) || null,
          runtime_minutes: seconds > 0 ? Math.round(seconds / 60) : null,
          poster_url: cleanUrl(book.coverart_thumbnail || book.coverart_jpg, "librivox.org"),
          creator: authors || "LibriVox volunteers",
          license: "Dominio público declarado por LibriVox en EE. UU.; derechos de grabación y texto para Colombia pendientes de verificación",
          credit: "LibriVox · grabaciones de voluntarios. Atribución al lector y al autor cuando figuran en la ficha oficial.",
          catalog_source: page,
          reader_url: page,
          audio_url: null,
          audio_tracks: [],
          audio_languages: bookLanguage ? [bookLanguage] : [],
          content_type: "audiobook",
          content_metadata: {
            catalog_provider: "librivox",
            catalog_availability: LIBRIVOX_PENDING_CATALOG_AVAILABILITY,
            provider_id: id,
            rss_url: cleanUrl(book.url_rss, "librivox.org"),
            archive_zip_url: cleanUrl(book.url_zip_file, "archive.org"),
            recording_license: "public_domain_us",
            local_rights_review: "required",
            commercial_reuse_permitted: false,
            rights_review_note: "Requiere revisión jurídica específica en Colombia del texto, posibles traducciones, edición y grabación. La declaración de dominio público en EE. UU. no acredita por sí sola el estado de derechos en Colombia.",
            commercial_reuse_review_note: "NOIR VAULT no tiene autorización acreditada para alojar, reproducir ni redistribuir comercialmente este audiolibro. Mantener solo el enlace a la ficha oficial externa hasta verificar todos los derechos aplicables.",
            source_language: language || null,
            number_of_audio_sections: Number(book.num_sections) || null,
            playable_audio_sections: 0,
            official_audio_sections: Number(book.num_sections) || null,
            direct_playback_enabled: false,
            playback_mode: "official_external_page_pending_local_rights_review",
          },
          published: true,
          // Keep external-only records out of the playable/available catalog until local rights review is complete.
          status: LIBRIVOX_PENDING_CATALOG_STATUS,
        }];
      });
      // Do not advance the provider offset for a non-empty page that produced
      // no usable catalog rows; the same page must remain retryable.
      try {
        assertLibriVoxPageHasImportableEntries(page.fetchedCount, entries.length);
      } catch (error) {
        return NextResponse.json(
          {
            error: error instanceof Error
              ? error.message
              : "LibriVox devolvió una página sin audiolibros importables.",
            recovery: {
              offset,
              nextOffset: offset + page.fetchedCount,
              fetchedCount: page.fetchedCount,
              validThisBatch: entries.length,
            },
          },
          { status: 409 },
        );
      }
      // Avoid large PostgREST IN filters built from URLs or titles: commas and
      // parentheses in those values are part of the filter grammar and can
      // turn a valid catalog page into HTTP 400. Look up this provider by its
      // structured metadata, then compare exact source strings in memory.
      const existingSources = entries.length
        ? await db.from("movies")
          .select("catalog_source")
          .contains("content_metadata", { catalog_provider: LIBRIVOX_SOURCE })
        : { data: [], error: null };
      if (existingSources.error) throw existingSources.error;
      const newRows = filterNewLibriVoxRows(
        entries,
        (existingSources.data || []).map((row: { catalog_source: string }) => row.catalog_source),
        [],
      );
      let importedCount = 0;
      if (newRows.length) {
        // The database enforces title uniqueness across every provider. Ignore
        // a concurrent insert on that same unique key instead of wedging the
        // LibriVox cursor after a successful provider response.
        const inserted = await db.from("movies")
          .upsert(newRows, { onConflict: "title", ignoreDuplicates: true })
          .select("id");
        if (inserted.error) throw inserted.error;
        importedCount = inserted.data?.length || 0;
      }
      const nextOffset = offset + page.fetchedCount;
      const complete = page.fetchedCount < LIBRIVOX_IMPORT_BATCH_SIZE;
      console.info("[catalog-sync:librivox] batch processed", {
        fetched: page.fetchedCount,
        valid: books.length,
        skippedMalformed: page.skippedInvalidCount,
        skippedExistingOrDuplicateTitles: entries.length - newRows.length,
        inserted: importedCount,
        nextOffset,
        complete,
      });
      const librivoxCount = await db.from("movies")
        .select("id", { count: "exact", head: true })
        .eq("content_metadata->>catalog_provider", "librivox");
      if (librivoxCount.error) throw librivoxCount.error;
      const total = librivoxCount.count || 0;
      const updated = await db.from("catalog_import_state").update({
        next_offset: nextOffset, completed: complete, total_imported: total, updated_at: new Date().toISOString()
      })
        .eq("source", LIBRIVOX_SOURCE)
        .eq("next_offset", offset)
        .eq("completed", false)
        .eq("total_imported", observedTotal)
        .eq("updated_at", lockUntil)
        .select("source")
        .maybeSingle();
      if (updated.error) throw updated.error;
      if (!updated.data) {
        // This request may have inserted rows before losing the checkpoint race.
        // Reconcile the display counter without touching the cursor/completion flag.
        const reconciled = await db.from("catalog_import_state")
          .update({ total_imported: total })
          .eq("source", LIBRIVOX_SOURCE)
          .lt("total_imported", total);
        if (reconciled.error) console.error("[catalog-sync:librivox] import counter reconciliation failed", reconciled.error);
        return NextResponse.json(
          {
            error: "Otra sincronización avanzó el checkpoint de LibriVox. El resultado de este lote no puede sobrescribir el estado actual.",
            code: "stale-checkpoint",
          },
          { status: 409 },
        );
      }
      checkpointCommitted = true;
      return NextResponse.json({
        source: "LibriVox",
        fetchedThisBatch: page.fetchedCount,
        validThisBatch: books.length,
        skippedMalformedThisBatch: page.skippedInvalidCount,
        importedThisBatch: importedCount,
        skippedDuplicateThisBatch: entries.length - importedCount,
        importedSoFar: total,
        offset,
        nextOffset,
        complete,
        playback: "Solo se abre la ficha oficial de LibriVox. La reproducción directa dentro de NOIR queda desactivada hasta verificar en Colombia los derechos del texto, la traducción y la grabación.",
        rights: "Las grabaciones son de dominio público en EE. UU.; revisar la situación legal del texto en Colombia."
      });
      } finally {
        if (!checkpointCommitted) {
          const released = await db.from("catalog_import_state")
            .update({ updated_at: new Date().toISOString() })
            .eq("source", LIBRIVOX_SOURCE)
            .eq("updated_at", lockUntil);
          if (released.error) {
            console.error("[catalog-sync:librivox] import lease release failed", released.error);
          }
        }
      }
    };
    const importLibriVoxAudioTracks = async () => {
      // Track URLs can only be prepared by a signed-in administrator. The
      // existing rights notes, soon status and unpublished state are retained.
      if (!adminAuthorized || request.method !== "POST") {
        return NextResponse.json(
          { error: "La preparación de pistas LibriVox requiere una sesión administradora y POST." },
          { status: 403 },
        );
      }

      const spanishBooksResult = await db.from("movies")
        .select("id,title,audio_tracks,content_metadata")
        .eq("content_type", "audiobook")
        .contains("content_metadata", { catalog_provider: LIBRIVOX_SOURCE })
        .eq("content_metadata->>source_language", "Spanish")
        .order("id", { ascending: true })
        .limit(200);
      if (spanishBooksResult.error) throw spanishBooksResult.error;

      const allSpanishBooks = spanishBooksResult.data || [];
      const pendingBooks = allSpanishBooks.filter((book) =>
        !Array.isArray(book.audio_tracks) || book.audio_tracks.length === 0
      );
      const batch = pendingBooks.slice(0, LIBRIVOX_AUDIO_TRACK_BATCH_SIZE);
      let booksUpdated = 0;
      let tracksAdded = 0;
      const failedBooks: Array<{ title: string; reason: string }> = [];

      for (let index = 0; index < batch.length; index += 1) {
        const book = batch[index];
        const metadata = book.content_metadata && typeof book.content_metadata === "object" && !Array.isArray(book.content_metadata)
          ? book.content_metadata as Record<string, unknown>
          : {};
        const providerId = String(metadata.provider_id || "").trim();

        try {
          if (!/^\d{1,12}$/.test(providerId)) {
            throw new Error("La ficha no tiene un identificador numérico de LibriVox válido.");
          }

          const query = new URLSearchParams({ project_id: providerId, format: "json" });
          const tracksUrl = "https://librivox.org/api/feed/audiotracks?" + query.toString();
          const fetchTracks = () => fetch(tracksUrl, {
            headers: {
              "User-Agent": "NOIRVAULT/7.0 admin-only LibriVox chapter metadata importer",
              "Accept": "application/json",
            },
            cache: "no-store",
            signal: AbortSignal.timeout(9000),
          });
          let response = await fetchTracks();
          if (response.status === 429) {
            const retryAfterSeconds = parseLibriVoxRetryAfter(response.headers.get("retry-after"));
            if (retryAfterSeconds <= 3) {
              // Drain the rate-limit response before waiting, then retry only once.
              await response.text().catch(() => "");
              await new Promise((resolve) => setTimeout(resolve, retryAfterSeconds * 1000));
              response = await fetchTracks();
            }
          }
          const responseText = await response.text();
          if (response.status === 429) {
            const retryAfterSeconds = parseLibriVoxRetryAfter(response.headers.get("retry-after"));
            console.warn("[catalog-sync:librivox-tracks] provider rate limited a chapter lookup", {
              bookId: providerId,
              retryAfterSeconds,
            });
            return NextResponse.json({
              error: "LibriVox pidió espaciar la preparación de pistas. No se avanzó esta ficha; vuelve a intentar en aproximadamente " + retryAfterSeconds + " segundos.",
              detail: formatLibriVoxHttpError(response.status, responseText),
              retryAfterSeconds,
              booksUpdated,
              tracksAdded,
              remainingSpanishBooksWithoutTracks: Math.max(0, pendingBooks.length - booksUpdated),
              failedBooks,
            }, {
              status: 429,
              headers: {
                "Retry-After": String(retryAfterSeconds),
                "Cache-Control": "no-store",
              },
            });
          }
          if (!response.ok) throw new Error(formatLibriVoxHttpError(response.status, responseText));

          let payload: unknown;
          try {
            payload = JSON.parse(responseText);
          } catch {
            throw new Error("LibriVox audiotracks API devolvió JSON no válido.");
          }
          const page = parseLibriVoxAudioTracks(payload, "es", true);
          if (!page.tracks.length) {
            throw new Error("El proveedor no devolvió enlaces MP3 directos de Archive.org válidos para esta ficha.");
          }

          const nextMetadata = {
            ...metadata,
            playable_audio_sections: page.tracks.length,
            admin_preview_tracks_loaded_at: new Date().toISOString(),
            playback_mode: "admin_preview_only_pending_local_rights_review",
            direct_playback_enabled: false,
            commercial_reuse_permitted: false,
            local_rights_review: "required",
          };
          // The Staging movies table has no has_playable_audio_track column.
          // Updating by the stable movie ID avoids a PostgREST schema error and
          // remains idempotent: the pending list is re-read on every batch.
          const updated = await db.from("movies")
            .update({
              audio_tracks: page.tracks,
              content_metadata: nextMetadata,
            })
            .eq("id", book.id)
            .select("id")
            .maybeSingle();
          if (updated.error) throw updated.error;
          if (updated.data) {
            booksUpdated += 1;
            tracksAdded += page.tracks.length;
          }
        } catch (error) {
          const reason = error instanceof Error ? error.message : "Error de proveedor no identificado.";
          failedBooks.push({
            title: String(book.title || "Audiolibro sin título"),
            reason: reason.slice(0, 220),
          });
        }

        // LibriVox asks API users to space requests to reduce load on its
        // volunteer-run infrastructure.
        if (index < batch.length - 1) {
          // LibriVox asks third-party clients to space requests by several seconds.
          await new Promise((resolve) => setTimeout(resolve, 4000));
        }
      }

      return NextResponse.json({
        source: "LibriVox · pistas oficiales por capítulo",
        batchSize: LIBRIVOX_AUDIO_TRACK_BATCH_SIZE,
        booksChecked: batch.length,
        booksUpdated,
        tracksAdded,
        failedBooks,
        remainingSpanishBooksWithoutTracks: Math.max(0, pendingBooks.length - booksUpdated),
        rights: "Todas las fichas continúan con revisión local pendiente, permiso comercial desactivado y estado en preparación. Las pistas solo quedan visibles para una sesión administradora; no se habilita reproducción pública ni se certifica español latino.",
      });
    };

    const requestedSource = new URL(request.url).searchParams.get("source") || SOURCE;
    importSource = requestedSource === LIBRIVOX_SOURCE
      ? LIBRIVOX_SOURCE
      : requestedSource === "librivox-tracks"
        ? "librivox-tracks"
        : SOURCE;
    if (requestedSource === LIBRIVOX_SOURCE) {
      return await importLibriVox();
    }
    if (requestedSource === "librivox-tracks") {
      return await importLibriVoxAudioTracks();
    }
    if (requestedSource !== SOURCE) {
      return NextResponse.json({ error: "Fuente de importación no reconocida." }, { status: 400 });
    }
    // Seed the Wikidata checkpoint on first use. Unlike LibriVox, this
    // provider previously assumed a row already existed, so a fresh Staging
    // database returned "No existe el estado inicial de la importación".
    const seed = await db.from("catalog_import_state").upsert(
      { source: SOURCE, next_offset: 0, completed: false, total_imported: 0 },
      { onConflict: "source", ignoreDuplicates: true }
    );
    if (seed.error) throw seed.error;
    const { data: state, error: stateError } = await db
      .from("catalog_import_state")
      .select("next_offset,completed,total_imported,updated_at")
      .eq("source", SOURCE)
      .maybeSingle();
    if (stateError) throw stateError;
    if (!state) throw new Error("No existe el estado inicial de la importación");

    const requestUrl = new URL(request.url);
    const isAuthorizedAdminPost = request.method === "POST" && adminAuthorized;
    const offsetOverride = parseWikidataOffsetOverride(
      requestUrl.searchParams.get("offset"),
      isAuthorizedAdminPost,
    );
    const expectedOffsetOverride = parseWikidataOffsetOverride(
      requestUrl.searchParams.get("expected_offset"),
      isAuthorizedAdminPost,
    );
    if (!offsetOverride.ok || !expectedOffsetOverride.ok) {
      const invalid = offsetOverride.ok ? expectedOffsetOverride : offsetOverride;
      const forbidden = !invalid.ok && invalid.reason === "admin-post-required";
      return NextResponse.json(
        {
          error: forbidden
            ? "La recuperación de Wikidata requiere una sesión administradora y una solicitud POST."
            : "Los offsets de recuperación de Wikidata deben ser enteros seguros no negativos.",
        },
        { status: forbidden ? 403 : 400 },
      );
    }
    if ((offsetOverride.offset === null) !== (expectedOffsetOverride.offset === null)) {
      return NextResponse.json(
        { error: "La recuperación de Wikidata debe incluir el offset de destino y el checkpoint esperado." },
        { status: 400 },
      );
    }
    if (
      offsetOverride.offset !== null
      && !isValidWikidataRecoveryTarget(offsetOverride.offset, expectedOffsetOverride.offset!)
    ) {
      return NextResponse.json(
        { error: "La recuperación de Wikidata solo puede saltar una página de 20 resultados." },
        { status: 400 },
      );
    }

    const checkpointOffset = Number(state.next_offset);
    const observedTotal = Number(state.total_imported) || 0;
    if (!Number.isSafeInteger(checkpointOffset) || checkpointOffset < 0) {
      throw new Error("El checkpoint guardado de Wikidata no es válido.");
    }
    if (
      offsetOverride.offset !== null
      && (Boolean(state.completed) || expectedOffsetOverride.offset !== checkpointOffset)
    ) {
      return NextResponse.json(
        {
          error: "El checkpoint de Wikidata cambió o la importación ya terminó. Actualiza el panel.",
          code: "stale-checkpoint",
          currentOffset: checkpointOffset,
          complete: Boolean(state.completed),
        },
        { status: 409 },
      );
    }
    if (state.completed) {
      return NextResponse.json({
        source: "Wikidata + Wikimedia Commons",
        complete: true,
        importedSoFar: state.total_imported,
        message: "La importación inicial ya terminó.",
      });
    }
    if (isCatalogImportLockActive(state.updated_at)) {
      return NextResponse.json(
        { error: "Ya hay una sincronización de Wikidata en curso. Inténtalo de nuevo cuando termine.", code: "import-in-progress" },
        { status: 409, headers: { "Retry-After": "15" } },
      );
    }

    const lockUntil = createCatalogImportLockUntil();
    let claimQuery = db.from("catalog_import_state")
      .update({ updated_at: lockUntil })
      .eq("source", SOURCE)
      .eq("next_offset", checkpointOffset)
      .eq("completed", false);
    claimQuery = state.updated_at == null
      ? claimQuery.is("updated_at", null)
      : claimQuery.eq("updated_at", state.updated_at);
    const claimed = await claimQuery.select("source").maybeSingle();
    if (claimed.error) throw claimed.error;
    if (!claimed.data) {
      return NextResponse.json(
        { error: "Otra sincronización de Wikidata reservó este lote. Actualiza el panel e inténtalo de nuevo.", code: "import-in-progress" },
        { status: 409, headers: { "Retry-After": "15" } },
      );
    }

    let checkpointCommitted = false;
    let offset = checkpointOffset;
    try {
      if (offsetOverride.offset !== null) {
        const transition = await db.from("catalog_import_state")
          .update({ next_offset: offsetOverride.offset })
          .eq("source", SOURCE)
          .eq("next_offset", checkpointOffset)
          .eq("completed", false)
          .eq("updated_at", lockUntil)
          .select("source")
          .maybeSingle();
        if (transition.error) throw transition.error;
        if (!transition.data) {
          return NextResponse.json(
            { error: "El checkpoint de Wikidata cambió durante la recuperación. Actualiza el panel.", code: "stale-checkpoint" },
            { status: 409 },
          );
        }
        // Persist the administrator-confirmed skip before fetching the page.
        // This makes a second consecutive blocked page recoverable as well.
        offset = offsetOverride.offset;
      }

    // Keep the source query limited to Spanish labels. The former English
    // fallback anti-join made the WDQS query time out or return HTTP 500.
    const sparql = buildWikidataFilmsQuery(offset, BATCH_SIZE);

    const response = await fetchWikidataResponse(sparql);

    const json: unknown = await response.json();
    const wikidataPage = parseWikidataBindings(json);
    const bindings = wikidataPage.bindings as WikidataFilm[];
    // A zero-row page is not enough evidence that a large source catalogue
    // is exhausted. The primary endpoint has already been retried against the
    // legacy endpoint for this response; keep the cursor unchanged and surface
    // a retryable error instead of marking the import complete prematurely.
    if (wikidataPage.fetchedCount === 0) {
      // Both independent Wikidata endpoints confirmed there are no more rows.
      // Persist completion so exact multiples of the 20-row batch size do not
      // leave the main film importer stuck on a permanently empty final page.
      const wikidataCount = await db.from("movies")
        .select("id", { count: "exact", head: true })
        .eq("content_type", "movie")
        .not("wikidata_id", "is", null);
      if (wikidataCount.error) throw wikidataCount.error;
      const importedSoFar = wikidataCount.count || 0;
      const completed = await db.from("catalog_import_state")
        .update({
          completed: true,
          total_imported: importedSoFar,
          updated_at: new Date().toISOString(),
        })
        .eq("source", SOURCE)
        .eq("next_offset", offset)
        .eq("completed", false)
        .eq("total_imported", observedTotal)
        .eq("updated_at", lockUntil)
        .select("source")
        .maybeSingle();
      if (completed.error) throw completed.error;
      if (!completed.data) {
        return NextResponse.json({
          error: "El checkpoint de Wikidata cambió al cerrar la importación. Actualiza el panel.",
          code: "stale-checkpoint",
          importedSoFar,
        }, { status: 409 });
      }
      checkpointCommitted = true;
      return NextResponse.json({
        source: "Wikidata + Wikimedia Commons",
        complete: true,
        importedSoFar,
        nextOffset: offset,
        message: "Los dos servicios confirmaron el final del catálogo. No se asignaron vídeos.",
      });
    }
    if (wikidataPage.skippedInvalidCount > 0) {
      console.warn("[catalog-sync:wikidata] skipped malformed provider rows", {
        offset,
        fetched: wikidataPage.fetchedCount,
        skipped: wikidataPage.skippedInvalidCount,
      });
    }
    if (wikidataPage.fetchedCount > 0 && bindings.length === 0) {
      return NextResponse.json({
        error: "Wikidata devolvió una página no vacía sin registros utilizables; se conserva el cursor para reintentar o saltar esta página con confirmación.",
        code: "invalid-provider-page",
        fetchedThisBatch: wikidataPage.fetchedCount,
        skippedMalformedThisBatch: wikidataPage.skippedInvalidCount,
        recovery: {
          offset,
          nextOffset: offset + wikidataPage.fetchedCount,
          fetchedCount: wikidataPage.fetchedCount,
          validThisBatch: bindings.length,
        },
      }, { status: 409 });
    }
    const fileTitles = bindings
      .map((item) => item.imageSample?.value ? commonsFileTitle(item.imageSample.value) : null)
      .filter((value): value is string => Boolean(value));
    const requestedQids = [...new Set(bindings
      .map((item) => item.film.value.split("/").pop() || "")
      .filter((qid) => /^Q[1-9][0-9]*$/i.test(qid)))];
    const [images, existingQidResult] = await Promise.all([
      fetchCommonsImages(fileTitles),
      requestedQids.length
        ? db.from("movies")
          .select("wikidata_id,poster_url,license,credit")
          .in("wikidata_id", requestedQids)
        : Promise.resolve({ data: [], error: null }),
    ]);
    if (existingQidResult.error) throw existingQidResult.error;
    const existingByQid = new Map<string, {
      wikidata_id: string;
      poster_url: string | null;
      license: string | null;
      credit: string | null;
    }>();
    for (const row of existingQidResult.data || []) {
      existingByQid.set(row.wikidata_id, row);
    }

    const today = new Date().toISOString().slice(0, 10);
    const rows = bindings.flatMap((item) => {
      const qid = item.film.value.split("/").pop() || "";
      const title = safeText(item.filmLabel.value);
      if (!/^Q[1-9][0-9]*$/i.test(qid)) return [];
      const genre = safeText(item.genres?.value) || "Cine";
      // Do not publish unlabelled Wikidata entities or adult-film records.
      if (!title || /^Q[0-9]+$/i.test(title)) return [];
      if (/pornographic film|cine pornográfico/i.test(genre)) return [];

      const fileTitle = item.imageSample?.value ? commonsFileTitle(item.imageSample.value) : null;
      const image = fileTitle ? images.get(fileTitle) : undefined;
      const imageMetadata = buildWikidataImageMetadata(qid, image, existingByQid.get(qid));
      const releaseDate = item.releaseDate?.value?.slice(0, 10) || null;
      const releaseYear = releaseDate ? Number(releaseDate.slice(0, 4)) || null : null;
      return [{
        wikidata_id: qid,
        title,
        synopsis: safeText(item.filmDescription?.value) || null,
        genre,
        release_year: releaseYear,
        release_date: releaseDate,
        ...imageMetadata,
        creator: "Información de Wikidata",
        catalog_source: `https://www.wikidata.org/wiki/${qid}`,
        content_metadata: {
          catalog_availability: releaseDate && releaseDate > today ? "upcoming" : "source_pending",
        },
        published: true,
        status: "soon",
      }];
    });

    const titleRows = rows.length
      ? await db.from("movies")
        .select("title,wikidata_id")
        .in("title", [...new Set(rows.map((row) => row.title))])
      : { data: [], error: null };
    if (titleRows.error) throw titleRows.error;
    const safeRows = filterWikidataRowsWithoutTitleConflicts(rows, titleRows.data || []);
    if (rows.length !== safeRows.length) {
      console.warn("[catalog-sync:wikidata] skipped titles owned by another catalogue record", {
        skipped: rows.length - safeRows.length,
      });
    }
    const existingQids = new Set(existingByQid.keys());
    const importedThisBatch = safeRows.filter((row) => !existingQids.has(row.wikidata_id)).length;
    const updatedThisBatch = safeRows.length - importedThisBatch;

    if (safeRows.length) {
      const { error } = await db.from("movies").upsert(safeRows, {
        onConflict: "wikidata_id",
        ignoreDuplicates: false,
      });
      if (error) throw error;
    }

    // Recompute the source total from persisted rows rather than incrementing
    // from a stale checkpoint. This keeps retries idempotent after a partial
    // success and reconciles rows inserted by a request that lost the CAS race.
    const wikidataCount = await db.from("movies")
      .select("id", { count: "exact", head: true })
      .eq("content_type", "movie")
      .not("wikidata_id", "is", null);
    if (wikidataCount.error) throw wikidataCount.error;
    const importedSoFar = wikidataCount.count || 0;
    const nextOffset = offset + wikidataPage.fetchedCount;
    const complete = wikidataPage.fetchedCount < BATCH_SIZE;
    const updated = await db
      .from("catalog_import_state")
      .update({
        next_offset: nextOffset,
        completed: complete,
        total_imported: importedSoFar,
        updated_at: new Date().toISOString(),
      })
      .eq("source", SOURCE)
      .eq("next_offset", offset)
      .eq("completed", false)
      .eq("total_imported", observedTotal)
      .eq("updated_at", lockUntil)
      .select("source")
      .maybeSingle();
    if (updated.error) throw updated.error;
    if (!updated.data) {
      // Keep the count accurate even when this request lost the cursor race.
      const reconciled = await db.from("catalog_import_state")
        .update({ total_imported: importedSoFar })
        .eq("source", SOURCE)
        .lt("total_imported", importedSoFar);
      if (reconciled.error) console.error("[catalog-sync:wikidata] import counter reconciliation failed", reconciled.error);
      return NextResponse.json({
        error: "Otra sincronización avanzó el checkpoint de Wikidata. El cursor de esta solicitud no puede sobrescribir el estado actual.",
        code: "stale-checkpoint",
        importedSoFar,
      }, { status: 409 });
    }

    checkpointCommitted = true;
    return NextResponse.json({
      source: "Wikidata + imágenes de Wikimedia Commons con licencias reutilizables",
      importedThisBatch,
      updatedThisBatch,
      processedThisBatch: safeRows.length,
      skippedDuplicateTitles: rows.length - safeRows.length,
      skippedMalformedThisBatch: wikidataPage.skippedInvalidCount,
      importedSoFar,
      postersWithVerifiedLicense: safeRows.filter((row) => row.poster_url).length,
      offset,
      nextOffset,
      complete,
      playback: "No se asignan vídeos: los derechos de exhibición se verifican por separado.",
    });
    } finally {
      if (!checkpointCommitted) {
        const released = await db.from("catalog_import_state")
          .update({ updated_at: new Date().toISOString() })
          .eq("source", SOURCE)
          .eq("updated_at", lockUntil);
        if (released.error) {
          console.error("[catalog-sync:wikidata] import lease release failed", released.error);
        }
      }
    }
  } catch (error) {
    const diagnostic = summarizeCatalogSyncError(importSource, error);
    console.error("Open catalog sync failed", diagnostic);
    return NextResponse.json({
      error: "Falló la importación desde fuentes abiertas",
      detail: diagnostic.message,
      source: diagnostic.source,
    }, { status: 502 });
  }
}

export async function GET(request: NextRequest) {
  // GET is reserved for Vercel Cron. Browser/admin-triggered imports must use POST.
  const secret = process.env.CRON_SECRET;
  const authorization = request.headers.get("authorization");
  if (!secret || authorization !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Esta ruta GET está reservada para tareas programadas." }, { status: 401 });
  }
  return runCatalogSync(request);
}

export async function POST(request: NextRequest) {
  return runCatalogSync(request);
}
