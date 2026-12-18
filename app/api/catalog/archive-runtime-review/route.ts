import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isSameOriginWrite } from "@/lib/same-origin-write";
import { parseInternetArchiveItemRuntimeSeconds } from "@/lib/internet-archive-import";

export const runtime = "nodejs";
export const maxDuration = 60;

const BATCH_SIZE = 20;
const CONCURRENCY = 4;
const METADATA_URL = "https://archive.org/metadata/";

type PendingRuntimeRow = {
  id: string;
  title: string;
  content_metadata: unknown;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function safeProviderId(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const id = value.trim();
  return /^[a-z0-9][a-z0-9._-]{1,99}$/i.test(id) ? id : null;
}

export async function POST(request: NextRequest) {
  if (!isSameOriginWrite(request.headers.get("origin"), request.url)) {
    return NextResponse.json(
      { error: "La revisión manual solo acepta solicitudes del mismo origen." },
      { status: 403, headers: { "Cache-Control": "no-store" } },
    );
  }

  const db = await createClient();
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
    return NextResponse.json({ error: "Esta acción requiere una cuenta administradora." }, { status: 403 });
  }

  // Read only one bounded batch. A global exact count over the filtered
  // metadata queue is unnecessary for processing and can time out on the free
  // database tier. Failed checks become eligible again after 24 hours.
  const retryBefore = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const pending = await db.from("movies")
    .select("id,title,content_metadata")
    .eq("published", false)
    .eq("content_type", "documentary")
    .eq("content_metadata->>catalog_provider", "internet_archive")
    .eq("content_metadata->>runtime_review_required", "true")
    .or("content_metadata->>runtime_review_attempted_at.is.null,content_metadata->>runtime_review_attempted_at.lt." + retryBefore)
    .order("title", { ascending: true })
    .limit(BATCH_SIZE);

  if (pending.error) {
    return NextResponse.json({ error: "No se pudo consultar la cola de duraciones pendientes." }, { status: 500 });
  }

  const rows = (pending.data || []) as PendingRuntimeRow[];
  const attemptAt = new Date().toISOString();
  let updateConflicts = 0;
  const markAttempt = async (row: PendingRuntimeRow, metadata: Record<string, unknown>) => {
    const marked = await db.from("movies").update({
      content_metadata: { ...metadata, runtime_review_attempted_at: attemptAt },
    })
      .eq("id", row.id)
      .eq("published", false)
      .eq("content_type", "documentary")
      .eq("content_metadata->>runtime_review_required", "true")
      .select("id")
      .maybeSingle();
    if (marked.error || !marked.data) updateConflicts += 1;
  };
  let checked = 0;
  let newlyClassifiedShorts = 0;
  let confirmedDocumentaries = 0;
  let unresolved = 0;
  let unavailable = 0;
  let timedOut = 0;

  for (let start = 0; start < rows.length; start += CONCURRENCY) {
    const group = rows.slice(start, start + CONCURRENCY);
    await Promise.all(group.map(async (row) => {
      const metadata = isRecord(row.content_metadata) ? row.content_metadata : {};
      const providerId = safeProviderId(metadata.provider_id);
      if (!providerId) {
        unresolved += 1;
        await markAttempt(row, metadata);
        return;
      }

      let response: Response;
      try {
        response = await fetch(METADATA_URL + encodeURIComponent(providerId), {
          headers: {
            Accept: "application/json",
            "User-Agent": "NOIRVAULT/7.0 (archival runtime review)",
          },
          cache: "no-store",
          signal: AbortSignal.timeout(5000),
        });
      } catch (error) {
        if (error instanceof Error && (error.name === "TimeoutError" || error.name === "AbortError")) {
          timedOut += 1;
        } else {
          unavailable += 1;
        }
        await markAttempt(row, metadata);
        return;
      }

      if (response.status === 429) {
        unavailable += 1;
        await markAttempt(row, metadata);
        return;
      }
      if (!response.ok) {
        unavailable += 1;
        await markAttempt(row, metadata);
        return;
      }

      const payload: unknown = await response.json().catch(() => null);
      const seconds = parseInternetArchiveItemRuntimeSeconds(payload);
      checked += 1;
      if (seconds === null) {
        unresolved += 1;
        await markAttempt(row, metadata);
        return;
      }

      const isShort = seconds < 30 * 60;
      const nextMetadata = {
        ...metadata,
        runtime_seconds: seconds,
        runtime_review_required: false,
        runtime_reviewed_at: attemptAt,
        runtime_review_attempted_at: attemptAt,
        runtime_review_source: "Internet Archive Item Metadata API",
        runtime_classification_rule: "Cortometraje: menos de 1800 segundos; documental: 1800 segundos o más.",
      };
      const update = await db.from("movies").update({
        content_type: isShort ? "short" : "documentary",
        genre: isShort ? "Cortometraje de archivo" : "Documental de archivo",
        runtime_minutes: Math.max(1, Math.round(seconds / 60)),
        duration: Math.max(1, Math.round(seconds / 60)) + " min",
        content_metadata: nextMetadata,
      })
        .eq("id", row.id)
        .eq("published", false)
        .eq("content_type", "documentary")
        .eq("content_metadata->>runtime_review_required", "true")
        .select("id")
        .maybeSingle();

      if (update.error || !update.data) {
        updateConflicts += 1;
        return;
      }
      if (isShort) newlyClassifiedShorts += 1;
      else confirmedDocumentaries += 1;
    }));

    if (start + CONCURRENCY < rows.length) {
      await new Promise((resolve) => setTimeout(resolve, 500));
    }
  }

  const pendingBase = () => db.from("movies")
    .select("id")
    .eq("published", false)
    .eq("content_type", "documentary")
    .eq("content_metadata->>catalog_provider", "internet_archive")
    .eq("content_metadata->>runtime_review_required", "true");

  // Use one-row existence checks instead of two exact counts. This keeps the
  // action bounded and distinguishes work still pending from items cooling
  // down after a provider timeout or unavailable response.
  const [remaining, eligibleRemaining] = await Promise.all([
    pendingBase().limit(1),
    pendingBase()
      .or("content_metadata->>runtime_review_attempted_at.is.null,content_metadata->>runtime_review_attempted_at.lt." + retryBefore)
      .limit(1),
  ]);

  if (remaining.error || eligibleRemaining.error) {
    return NextResponse.json({ error: "La revisión se ejecutó, pero no se pudo comprobar la cola pendiente." }, { status: 500 });
  }

  const hasRemainingPending = (remaining.data || []).length > 0;
  const hasEligiblePending = (eligibleRemaining.data || []).length > 0;

  return NextResponse.json({
    source: "Internet Archive · Prelinger",
    fetchedThisBatch: rows.length,
    checked,
    newlyClassifiedShorts,
    confirmedDocumentaries,
    unresolved,
    unavailable,
    timedOut,
    updateConflicts,
    hasRemainingPending,
    hasEligiblePending,
    complete: !hasRemainingPending,
    playback: "Solo se revisó la duración y clasificación. Todas las fichas permanecen ocultas y sin reproducción directa; no se cambiaron los permisos de derechos.",
  });
}
