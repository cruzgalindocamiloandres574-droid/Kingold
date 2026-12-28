import { NextRequest, NextResponse } from "next/server";
import { createClient as createSessionClient } from "@/lib/supabase/server";
import { isSameOriginWrite } from "@/lib/same-origin-write";
import { createCatalogImportLockUntil, isCatalogImportLockActive } from "@/lib/catalog-import-lock";
import {
  buildInternetArchiveCatalogRow,
  getInternetArchiveImportSourceKey,
  getInternetArchivePageProgress,
  INTERNET_ARCHIVE_IMPORT_BATCH_SIZE,
  INTERNET_ARCHIVE_METADATA_URL,
  INTERNET_ARCHIVE_PUBLIC_SEARCH_URL,
  parseInternetArchiveSearchPage,
  parseInternetArchiveRuntimeSeconds,
  parseInternetArchiveItemRuntimeSeconds,
  shouldIncludeInternetArchiveRowForSection,
  shouldReclassifyPendingInternetArchiveRuntime,
  type InternetArchiveRecord,
} from "@/lib/internet-archive-import";

export const runtime = "nodejs";
export const maxDuration = 60;

function safeProviderError(value: string): string {
  return value.replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim().slice(0, 180);
}

async function enrichShortFilmRuntimes(records: InternetArchiveRecord[]) {
  const enriched: InternetArchiveRecord[] = [];
  let checked = 0;
  let timedOut = 0;
  let unavailable = 0;

  for (let index = 0; index < records.length; index += 4) {
    const group = records.slice(index, index + 4);
    const results = await Promise.all(group.map(async (record) => {
      if (parseInternetArchiveRuntimeSeconds(record.runtime) !== null) return record;
      const identifier = typeof record.identifier === "string" ? record.identifier.trim() : "";
      if (!identifier) return record;

      let response: Response;
      try {
        response = await fetch(INTERNET_ARCHIVE_METADATA_URL + encodeURIComponent(identifier), {
          headers: {
            Accept: "application/json",
            "User-Agent": "NOIRVAULT/7.0 (archival short-film runtime verification)",
          },
          cache: "no-store",
          signal: AbortSignal.timeout(2500),
        });
      } catch (error) {
        if (error instanceof Error && (error.name === "TimeoutError" || error.name === "AbortError")) {
          timedOut += 1;
          return record;
        }
        // A transient failure for one metadata record must not discard the
        // other records in this import page. The checkpoint can still advance.
        unavailable += 1;
        return record;
      }

      if (response.status === 404) {
        unavailable += 1;
        return record;
      }
      if (response.status === 429) {
        // A throttled item-metadata request must not discard the entire
        // catalogue page. Keep its runtime unresolved; the admin review queue
        // can retry it later without blocking the import checkpoint.
        unavailable += 1;
        return record;
      }
      if (!response.ok) {
        unavailable += 1;
        return record;
      }

      try {
        const payload: unknown = await response.json();
        const seconds = parseInternetArchiveItemRuntimeSeconds(payload);
        checked += 1;
        return seconds === null ? record : { ...record, runtime: seconds };
      } catch {
        unavailable += 1;
        return record;
      }
    }));

    enriched.push(...results);
    if (index + 4 < records.length) {
      await new Promise((resolve) => setTimeout(resolve, 750));
    }
  }

  return { records: enriched, checked, timedOut, unavailable };
}

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  if (searchParams.get("section") !== "short" || searchParams.get("mode") !== "backfill") {
    return NextResponse.json(
      { error: "La consulta de estado solo está disponible para la recuperación histórica de cortometrajes." },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  let db: Awaited<ReturnType<typeof createSessionClient>>;
  try {
    db = await createSessionClient();
    const { data: { user }, error: authError } = await db.auth.getUser();
    if (!user || authError) {
      return NextResponse.json(
        { error: "Debes iniciar sesión con una cuenta administradora." },
        { status: 401, headers: { "Cache-Control": "no-store" } },
      );
    }
    const { data: profile, error: profileError } = await db
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .maybeSingle();
    if (profileError || profile?.role !== "admin") {
      return NextResponse.json(
        { error: "Esta cuenta no tiene permisos de administración." },
        { status: 403, headers: { "Cache-Control": "no-store" } },
      );
    }
  } catch {
    return NextResponse.json(
      { error: "No se pudo verificar la sesión administradora." },
      { status: 401, headers: { "Cache-Control": "no-store" } },
    );
  }

  const sourceKey = getInternetArchiveImportSourceKey("short", "backfill");
  const { data: state, error } = await db
    .from("catalog_import_state")
    .select("next_offset,completed,total_imported,updated_at")
    .eq("source", sourceKey)
    .maybeSingle();

  if (error) {
    return NextResponse.json(
      { error: "No se pudo consultar el checkpoint de recuperación histórica." },
      { status: 500, headers: { "Cache-Control": "no-store" } },
    );
  }

  const checkpoint = state
    ? {
        nextOffset: Number(state.next_offset),
        completed: Boolean(state.completed),
        totalImported: Number(state.total_imported) || 0,
        updatedAt: typeof state.updated_at === "string" ? state.updated_at : null,
        lockActive: isCatalogImportLockActive(state.updated_at),
      }
    : null;

  return NextResponse.json(
    { source: "Internet Archive · Prelinger", section: "short", mode: "backfill", checkpoint },
    { headers: { "Cache-Control": "no-store" } },
  );
}

export async function POST(request: NextRequest) {
  const searchParams = new URL(request.url).searchParams;
  const section = searchParams.get("section");
  const requestedMode = searchParams.get("mode");
  const mode = requestedMode === "backfill" ? "backfill" : "normal";
  if (requestedMode && requestedMode !== "backfill") {
    return NextResponse.json({ error: "El modo de importación seleccionado no es válido." }, { status: 400 });
  }
  if (section !== "documentary" && section !== "short") {
    return NextResponse.json({ error: "Selecciona documental o cortometraje." }, { status: 400 });
  }
  if (mode === "backfill" && section !== "short") {
    return NextResponse.json({ error: "La recuperación histórica solo está habilitada para cortometrajes." }, { status: 400 });
  }

  if (!isSameOriginWrite(request.headers.get("origin"), request.url)) {
    return NextResponse.json(
      { error: "La importación manual solo acepta solicitudes del mismo origen." },
      { status: 403, headers: { "Cache-Control": "no-store" } },
    );
  }

  let db: Awaited<ReturnType<typeof createSessionClient>>;
  try {
    db = await createSessionClient();
    const { data: { user }, error: authError } = await db.auth.getUser();
    if (!user || authError) {
      return NextResponse.json({ error: "Debes iniciar sesión con una cuenta administradora." }, { status: 401 });
    }
    const { data: profile, error: profileError } = await db
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .maybeSingle();
    if (profileError || profile?.role !== "admin") {
      return NextResponse.json({ error: "Esta cuenta no tiene permisos de administración." }, { status: 403 });
    }
  } catch {
    return NextResponse.json({ error: "No se pudo verificar la sesión administradora." }, { status: 401 });
  }

  const sourceKey = getInternetArchiveImportSourceKey(section, mode);
  let checkpointCommitted = false;
  let lockUntil: string | null = null;

  try {
    const seed = await db.from("catalog_import_state").upsert(
      { source: sourceKey, next_offset: 0, completed: false, total_imported: 0 },
      { onConflict: "source", ignoreDuplicates: true },
    );
    if (seed.error) throw seed.error;

    const { data: state, error: stateError } = await db
      .from("catalog_import_state")
      .select("next_offset,completed,total_imported,updated_at")
      .eq("source", sourceKey)
      .maybeSingle();
    if (stateError) throw stateError;
    if (!state) throw new Error("No existe el checkpoint de Internet Archive.");

    const offset = Number(state.next_offset);
    const previousTotal = Number(state.total_imported) || 0;
    if (!Number.isSafeInteger(offset) || offset < 0) {
      throw new Error("El checkpoint guardado de Internet Archive no es válido.");
    }
    if (state.completed) {
      return NextResponse.json({
        source: "Internet Archive · Prelinger",
        section,
        mode,
        complete: true,
        importedSoFar: previousTotal,
        message: mode === "backfill"
          ? "La recuperación histórica de cortometrajes ya terminó."
          : "La importación de esta sección ya terminó.",
      });
    }
    if (isCatalogImportLockActive(state.updated_at)) {
      return NextResponse.json(
        { error: "Ya hay una importación de Internet Archive en curso. Actualiza el panel cuando termine.", code: "import-in-progress" },
        { status: 409, headers: { "Retry-After": "15" } },
      );
    }

    lockUntil = createCatalogImportLockUntil();
    let claimQuery = db.from("catalog_import_state")
      .update({ updated_at: lockUntil })
      .eq("source", sourceKey)
      .eq("next_offset", offset)
      .eq("completed", false);
    claimQuery = state.updated_at == null
      ? claimQuery.is("updated_at", null)
      : claimQuery.eq("updated_at", state.updated_at);
    const claimed = await claimQuery.select("source").maybeSingle();
    if (claimed.error) throw claimed.error;
    if (!claimed.data) {
      return NextResponse.json(
        { error: "Otra solicitud reservó este lote de Internet Archive. Actualiza el panel e inténtalo de nuevo.", code: "import-in-progress" },
        { status: 409, headers: { "Retry-After": "15" } },
      );
    }

    const pageNumber = Math.floor(offset / INTERNET_ARCHIVE_IMPORT_BATCH_SIZE) + 1;
    // Query the collection page without license clauses because Elasticsearch
    // has rejected those filters. The mapper stores metadata internally only:
    // rows remain unpublished until commercial and metadata reuse rights clear.
    const query = "collection:prelinger AND mediatype:movies";
    const params = new URLSearchParams({
      q: query,
      rows: String(INTERNET_ARCHIVE_IMPORT_BATCH_SIZE),
      page: String(pageNumber),
      output: "json",
    });
    // Internet Archive's official client sends each selected field as an
    // indexed fl[n] parameter. A single fl[] value containing a CSV is
    // interpreted as one field name and can produce a JSON error envelope.
    const fields = [
      "identifier",
      "title",
      "licenseurl",
      "creator",
      "date",
      "year",
      "description",
      "runtime",
      "subject",
      "collection",
    ];
    fields.forEach((field, index) => params.set("fl[" + index + "]", field));
    params.set("sort[0]", "identifier asc");
    let response: Response;
    try {
      response = await fetch(INTERNET_ARCHIVE_PUBLIC_SEARCH_URL + "?" + params.toString(), {
        headers: {
          Accept: "application/json",
          "User-Agent": "NOIRVAULT/7.0 (archival catalogue metadata importer)",
        },
        cache: "no-store",
        signal: AbortSignal.timeout(25000),
      });
    } catch (error) {
      if (error instanceof Error && (error.name === "TimeoutError" || error.name === "AbortError")) {
        throw new Error("La búsqueda principal de Internet Archive superó el límite de 25 segundos. El lote se conserva para reintentar.");
      }
      throw error;
    }
    if (!response.ok) {
      const detail = safeProviderError(await response.text().catch(() => ""));
      throw new Error("Internet Archive respondió HTTP " + response.status + (detail ? " · " + detail : ""));
    }

    const payload: unknown = await response.json();
    const page = parseInternetArchiveSearchPage(payload);
    // Validate the provider page before enrichment or database writes. If a
    // truncated page arrives before the reported end, retain this checkpoint
    // and retry instead of marking the historical backfill complete early.
    const pageProgress = getInternetArchivePageProgress(
      offset,
      page,
      INTERNET_ARCHIVE_IMPORT_BATCH_SIZE,
    );

    // Advanced Search omits runtime for many Prelinger items. For short films,
    // resolve missing durations from the item's official metadata/manifest.
    const runtimeResolution = section === "short"
      ? await enrichShortFilmRuntimes(page.docs)
      : { records: page.docs, checked: 0, timedOut: 0, unavailable: 0 };
    // A slow item metadata request must not cancel the entire catalogue page.
    // Entries whose runtime remains unknown are classified as documentary
    // metadata and stay unpublished until an editor verifies their duration
    // and rights. The cursor can safely advance because the provider page was
    // parsed and all usable records are retained for the appropriate section.
    const sourceRecords = runtimeResolution.records;
    const seenTitles = new Set<string>();
    const rows = sourceRecords.flatMap((record) => {
      const row = buildInternetArchiveCatalogRow(record);
      if (!row) return [];
      // A short-film import must retain records whose runtime is still
      // unknown as unpublished documentary metadata. The admin flow reviews
      // that queue immediately after this import and can reclassify confirmed
      // shorts later. Previously this filter discarded those records before
      // they could enter the review queue.
      if (!shouldIncludeInternetArchiveRowForSection(row, record, section)) return [];
      const key = row.title.toLocaleLowerCase("es");
      if (seenTitles.has(key)) return [];
      seenTitles.add(key);
      return [row];
    });
    const unclassifiedThisBatch = section === "short"
      ? sourceRecords.filter((record) => parseInternetArchiveRuntimeSeconds(record.runtime) === null).length
      : 0;
    const overShortLimitThisBatch = section === "short"
      ? sourceRecords.filter((record) => {
        const seconds = parseInternetArchiveRuntimeSeconds(record.runtime);
        return seconds !== null && seconds >= 30 * 60;
      }).length
      : 0;

    let insertedCount = 0;
    let reclassifiedCount = 0;
    if (rows.length > 0 && section === "short") {
      const existing = await db.from("movies")
        .select("id,title,content_type,content_metadata,published")
        .in("title", rows.map((row) => row.title));
      if (existing.error) throw existing.error;
      const existingByTitle = new Map((existing.data || []).map((row) => [row.title, row]));
      const newRows: typeof rows = [];
      for (const row of rows) {
        const prior = existingByTitle.get(row.title);
        if (!prior) {
          newRows.push(row);
          continue;
        }
        const providerId = typeof row.content_metadata.provider_id === "string"
          ? row.content_metadata.provider_id
          : "";
        if (shouldReclassifyPendingInternetArchiveRuntime(prior, providerId)) {
          // Guard the write again in PostgREST so a row reviewed or published
          // after the preflight read cannot be overwritten by this import.
          const updated = await db.from("movies").update(row)
            .eq("id", prior.id)
            .eq("published", false)
            .eq("content_type", "documentary")
            .eq("content_metadata->>catalog_provider", "internet_archive")
            .eq("content_metadata->>provider_id", providerId)
            .eq("content_metadata->>runtime_review_required", "true")
            .eq("content_metadata->>rights_review_status", "manual_review_required")
            .eq("content_metadata->>commercial_reuse_permitted", "false")
            .select("id")
            .maybeSingle();
          if (updated.error) throw updated.error;
          if (updated.data) reclassifiedCount += 1;
        }
      }
      if (newRows.length > 0) {
        // The preflight title lookup improves reclassification, but it cannot
        // prevent a concurrent writer from inserting the same title. Let the
        // unique index arbitrate atomically and skip exact-title conflicts.
        const inserted = await db.from("movies")
          .upsert(newRows, { onConflict: "title", ignoreDuplicates: true })
          .select("id");
        if (inserted.error) throw inserted.error;
        insertedCount = inserted.data?.length || 0;
      }
    } else if (rows.length > 0) {
      const inserted = await db.from("movies")
        .upsert(rows, { onConflict: "title", ignoreDuplicates: true })
        .select("id");
      if (inserted.error) throw inserted.error;
      insertedCount = inserted.data?.length || 0;
    }

    const { nextOffset, complete } = pageProgress;
    // The exact count scanned the full provider catalogue after every
    // batch and could time out on the free database tier. An estimated count
    // keeps progress inexpensive; catalog section totals are shown separately
    // by the admin dashboard.
    const totalResult = await db.from("movies")
      .select("id", { count: "estimated", head: true })
      .eq("content_type", section)
      .contains("content_metadata", { catalog_provider: "internet_archive" });
    if (totalResult.error) throw totalResult.error;
    const total = totalResult.count ?? previousTotal + insertedCount + reclassifiedCount;

    const updated = await db.from("catalog_import_state").update({
      next_offset: nextOffset,
      completed: complete,
      total_imported: total,
      updated_at: new Date().toISOString(),
    })
      .eq("source", sourceKey)
      .eq("next_offset", offset)
      .eq("completed", false)
      .eq("total_imported", previousTotal)
      .eq("updated_at", lockUntil)
      .select("source")
      .maybeSingle();
    if (updated.error) throw updated.error;
    if (!updated.data) {
      return NextResponse.json(
        { error: "El checkpoint cambió durante la importación. Actualiza el panel antes de continuar.", code: "stale-checkpoint" },
        { status: 409 },
      );
    }

    checkpointCommitted = true;
    return NextResponse.json({
      source: "Internet Archive · Prelinger",
      section,
      mode,
      fetchedThisBatch: page.docs.length,
      eligibleThisBatch: rows.length,
      importedThisBatch: insertedCount + reclassifiedCount,
      newlyInsertedThisBatch: insertedCount,
      reclassifiedThisBatch: reclassifiedCount,
      runtimeCheckedThisBatch: runtimeResolution.checked,
      runtimeTimeoutsThisBatch: runtimeResolution.timedOut,
      runtimeUnavailableThisBatch: runtimeResolution.unavailable,
      unclassifiedThisBatch,
      overShortLimitThisBatch,
      skippedThisBatch: page.docs.length - insertedCount - reclassifiedCount,
      importedSoFar: total,
      offset,
      nextOffset,
      providerTotal: page.total,
      complete,
      rights: "Se guardan únicamente fichas internas de metadatos. No se publican ni se conectan archivos de vídeo/audio hasta verificar los derechos de la copia exacta, el permiso comercial y el derecho de reutilizar sus descripciones en Colombia.",
    });
  } catch (error) {
    const errorRecord = error && typeof error === "object"
      ? error as Record<string, unknown>
      : null;
    const rawMessage = error instanceof Error
      ? error.message
      : errorRecord
        ? [errorRecord.message, errorRecord.details, errorRecord.hint, errorRecord.code]
          .filter((value): value is string | number => typeof value === "string" || typeof value === "number")
          .map(String)
          .join(" · ")
        : String(error || "");
    const safeMessage = safeProviderError(rawMessage) || "No se pudo completar la importación de Internet Archive.";
    const errorName = error instanceof Error
      ? error.name
      : typeof errorRecord?.name === "string" ? errorRecord.name : "ProviderError";
    const errorCode = typeof errorRecord?.code === "string" ? errorRecord.code : undefined;
    console.error("[catalog-sync:internet-archive] import failed", {
      section,
      errorName,
      ...(errorCode ? { errorCode } : {}),
      message: safeMessage,
    });
    return NextResponse.json(
      {
        error: safeMessage,
        ...(errorCode ? { code: errorCode } : {}),
      },
      { status: 502 },
    );
  } finally {
    if (lockUntil && !checkpointCommitted) {
      const released = await db.from("catalog_import_state")
        .update({ updated_at: new Date().toISOString() })
        .eq("source", sourceKey)
        .eq("updated_at", lockUntil);
      if (released.error) {
        console.error("[catalog-sync:internet-archive] import lease release failed", released.error);
      }
    }
  }
}
