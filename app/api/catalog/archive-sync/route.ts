import { NextRequest, NextResponse } from "next/server";
import { createClient as createSessionClient } from "@/lib/supabase/server";
import { isSameOriginWrite } from "@/lib/same-origin-write";
import { createCatalogImportLockUntil, isCatalogImportLockActive } from "@/lib/catalog-import-lock";
import {
  buildInternetArchiveCatalogRow,
  INTERNET_ARCHIVE_IMPORT_BATCH_SIZE,
  INTERNET_ARCHIVE_PUBLIC_SEARCH_URL,
  parseInternetArchiveSearchPage,
} from "@/lib/internet-archive-import";

export const runtime = "nodejs";
export const maxDuration = 60;

const SOURCE = "internet_archive_prelinger";
// Keep the provider query simple: Elasticsearch has been rejecting the
// previous large OR expression. The mapper below applies the strict CC0 /
// CC BY / CC BY-SA allowlist after fetching these broader CC-declared records.
const COMMERCIAL_LICENSE_FILTER = "licenseurl:(*creativecommons.org*)";

function safeProviderError(value: string): string {
  return value.replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim().slice(0, 180);
}

export async function POST(request: NextRequest) {
  const section = new URL(request.url).searchParams.get("section");
  if (section !== "documentary" && section !== "short") {
    return NextResponse.json({ error: "Selecciona documental o cortometraje." }, { status: 400 });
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

  const sourceKey = SOURCE + "_" + section;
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
        complete: true,
        importedSoFar: previousTotal,
        message: "La importación de esta sección ya terminó.",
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
    // Query the collection only. Internet Archive's Elasticsearch backend
    // rejects some licenseurl wildcard clauses; apply the strict license
    // allowlist locally in buildInternetArchiveCatalogRow instead.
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
    const response = await fetch(INTERNET_ARCHIVE_PUBLIC_SEARCH_URL + "?" + params.toString(), {
      headers: {
        Accept: "application/json",
        "User-Agent": "NOIRVAULT/7.0 (archival catalogue metadata importer)",
      },
      cache: "no-store",
      signal: AbortSignal.timeout(25000),
    });
    if (!response.ok) {
      const detail = safeProviderError(await response.text().catch(() => ""));
      throw new Error("Internet Archive respondió HTTP " + response.status + (detail ? " · " + detail : ""));
    }

    const payload: unknown = await response.json();
    const page = parseInternetArchiveSearchPage(payload);
    if (page.docs.length === 0 && page.total > offset) {
      throw new Error("Internet Archive devolvió una página vacía antes del final del catálogo; se conserva el checkpoint para reintentar.");
    }

    const seenTitles = new Set<string>();
    const rows = page.docs.flatMap((record) => {
      const row = buildInternetArchiveCatalogRow(record);
      if (!row || row.content_type !== section) return [];
      const key = row.title.toLocaleLowerCase("es");
      if (seenTitles.has(key)) return [];
      seenTitles.add(key);
      return [row];
    });

    let insertedCount = 0;
    if (rows.length > 0) {
      const inserted = await db.from("movies")
        .upsert(rows, { onConflict: "title", ignoreDuplicates: true })
        .select("id");
      if (inserted.error) throw inserted.error;
      insertedCount = inserted.data?.length || 0;
    }

    const nextOffset = offset + page.docs.length;
    const complete = page.docs.length < INTERNET_ARCHIVE_IMPORT_BATCH_SIZE || nextOffset >= page.total;
    const totalResult = await db.from("movies")
      .select("id", { count: "exact", head: true })
      .eq("content_type", section)
      .contains("content_metadata", { catalog_provider: "internet_archive" });
    if (totalResult.error) throw totalResult.error;
    const total = totalResult.count || 0;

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
      fetchedThisBatch: page.docs.length,
      eligibleThisBatch: rows.length,
      importedThisBatch: insertedCount,
      skippedThisBatch: page.docs.length - insertedCount,
      importedSoFar: total,
      offset,
      nextOffset,
      providerTotal: page.total,
      complete,
      rights: "Solo se guardan metadatos con una declaración de licencia compatible detectada. Cada elemento permanece en preparación, sin vídeo, audio ni reproducción comercial, hasta una revisión independiente de derechos en Colombia.",
    });
  } catch (error) {
    console.error("[catalog-sync:internet-archive] import failed", {
      section,
      errorName: error instanceof Error ? error.name : "UnknownError",
      message: error instanceof Error ? safeProviderError(error.message) : "Unknown error",
    });
    return NextResponse.json(
      {
        error: error instanceof Error
          ? safeProviderError(error.message)
          : "No se pudo completar la importación de Internet Archive.",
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
