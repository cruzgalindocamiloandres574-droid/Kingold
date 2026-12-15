import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getSafeExternalEmbedUrl } from "@/lib/safe-external-embed";
import { getSafeAudioUrl, getSafeVideoUrl, hasSafeAudioTrack } from "@/lib/safe-media-url";
import { hasPremiumEntitlementForUser } from "@/lib/supabase/premium-entitlement";
import { shouldHidePlayableMediaForNonAdmin } from "@/lib/catalog-rights-visibility";
import { parseNoirStorageReference, signNoirStorageMedia } from "@/lib/supabase/noir-media-signing";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const PAGE_SIZE = 20;
const SAFE_EXTERNAL_EMBED_FILTER = [
  "content_metadata->>external_embed_url.like.https://www.youtube-nocookie.com/embed/%",
  "content_metadata->>external_embed_url.like.https://player.vimeo.com/video/%",
  "content_metadata->>external_embed_url.like.https://archive.org/embed/%",
  "content_metadata->>external_embed_url.like.https://video.blender.org/videos/embed/%",
].join(",");
const DIRECT_VIDEO_FILTER = [
  "video_url.ilike.%.mp4",
  "video_url.ilike.%.mp4?%",
  "video_url.ilike.%.webm",
  "video_url.ilike.%.webm?%",
  "fallback_video_url.ilike.%.mp4",
  "fallback_video_url.ilike.%.mp4?%",
  "fallback_video_url.ilike.%.webm",
  "fallback_video_url.ilike.%.webm?%",
  "and(content_metadata->>storage_media_type.eq.video,content_metadata->>storage_path.not.is.null)",
].join(",");
const DIRECT_AUDIO_FILTER = [
  "audio_url.ilike.%.mp3",
  "audio_url.ilike.%.mp3?%",
  "audio_url.ilike.%.m4a",
  "audio_url.ilike.%.m4a?%",
  "audio_url.ilike.%.m4b",
  "audio_url.ilike.%.m4b?%",
  "audio_url.ilike.%.ogg",
  "audio_url.ilike.%.ogg?%",
  "audio_url.ilike.%.opus",
  "audio_url.ilike.%.opus?%",
  "audio_url.ilike.%.wav",
  "audio_url.ilike.%.wav?%",
  "has_playable_audio_track.eq.true",
  "and(content_metadata->>storage_media_type.eq.audio,content_metadata->>storage_path.not.is.null)",
].join(",");
const DIRECT_MEDIA_FILTER = [DIRECT_VIDEO_FILTER, DIRECT_AUDIO_FILTER].join(",");
const PLAYABLE_MEDIA_FILTER = [DIRECT_MEDIA_FILTER, SAFE_EXTERNAL_EMBED_FILTER].join(",");
const METADATA_ONLY_VISIBILITY_FILTER =
  "and(video_url.is.null,fallback_video_url.is.null,audio_url.is.null,has_playable_audio_track.eq.false,content_metadata->>external_embed_url.is.null,content_metadata->>storage_path.is.null)";
const VERIFIED_COMMERCIAL_MEDIA_FILTERS = ["license_url", "rights_evidence_url", "source_page_url"].map((evidenceKey) =>
  `and(content_metadata->>commercial_reuse_permitted.eq.true,content_metadata->>commercial_reuse_basis.not.is.null,content_metadata->>commercial_reuse_basis.neq.,content_metadata->>license_basis.not.is.null,content_metadata->>license_basis.neq.,content_metadata->>rights_review_note.is.null,content_metadata->>commercial_reuse_review_note.is.null,content_metadata->>${evidenceKey}.like.https://%)`,
);
const NON_ADMIN_RIGHTS_VISIBILITY_FILTER = [
  METADATA_ONLY_VISIBILITY_FILTER,
  ...VERIFIED_COMMERCIAL_MEDIA_FILTERS,
].join(",");
const CATALOG_SELECT = "id,title,synopsis,genre,release_year,duration,poster_url,backdrop_url,video_url,fallback_video_url,audio_url,reader_url,content_type,season_number,episode_number,season_count,episode_count,chapter_count,content_metadata,creator,license,credit,status,original_language,vote_average,popularity,runtime_minutes,release_date,audio_tracks,subtitle_tracks,audio_languages,has_latin_spanish,catalog_source,requires_premium";

const PRIVATE_CATALOG_HEADERS = {
  "Cache-Control": "private, no-store",
  Vary: "Cookie",
};



async function attachSignedStorageMedia<T extends {
  content_metadata: unknown;
  video_url: string | null;
  audio_url: string | null;
}>(db: Awaited<ReturnType<typeof catalogClient>>, rows: T[]): Promise<T[]> {
  return Promise.all(rows.map(async (row) => {
    const reference = parseNoirStorageReference(row.content_metadata);
    if (!reference) return row;
    const signed = await signNoirStorageMedia(db, row.content_metadata);
    if (!signed) return row;
    return signed.kind === "video"
      ? { ...row, video_url: signed.url }
      : { ...row, audio_url: signed.url };
  }));
}

async function catalogClient() {
  // Keep the request's Supabase session so database RLS can decide whether
  // this viewer may read premium catalogue records.
  return createClient();
}

export async function GET(request: NextRequest) {
  try {
    const requestedPage = Number(request.nextUrl.searchParams.get("page") || 1);
    const page = Number.isFinite(requestedPage)
      ? Math.max(1, Math.min(5000, Math.floor(requestedPage)))
      : 1;
    const q = (request.nextUrl.searchParams.get("q") || "").trim().slice(0, 100);
    const searchTerms = q.replace(/[(),.%_*]/g, " ").trim().split(/\s+/).filter(Boolean);
    const genre = request.nextUrl.searchParams.get("genre");
    const year = request.nextUrl.searchParams.get("year");
    const language = request.nextUrl.searchParams.get("language");
    const audio = request.nextUrl.searchParams.get("audio");
    const playback = request.nextUrl.searchParams.get("playback");
    const type = request.nextUrl.searchParams.get("type");
    const featureOnly = request.nextUrl.searchParams.get("feature") === "1" && type === "movie";
    const allowedTypes = new Set(["movie","series","anime","manga","podcast","documentary","audiobook","concert","short"]);
    const db = await catalogClient();
    // Treat unresolved rights-review notes as a non-admin visibility block.
    // This is an application-layer safeguard in addition to the required
    // database RLS migration; direct Data API access must remain RLS-protected.
    let isCatalogAdmin = false;
    const { data: { user }, error: authError } = await db.auth.getUser();
    if (user && !authError) {
      const profile = await db.from("profiles")
        .select("role")
        .eq("id", user.id)
        .maybeSingle();
      isCatalogAdmin = !profile.error && profile.data?.role === "admin";
    }
    // The regular session client checks only this user's subscription row.
    // Query failures are fail-closed; administrator review remains available.
    let hasPremiumAccess = isCatalogAdmin;
    if (!hasPremiumAccess && user && !authError) {
      hasPremiumAccess = await hasPremiumEntitlementForUser(user.id);
    }

    const requestedId = (request.nextUrl.searchParams.get("id") || "").trim();
    if (requestedId) {
      if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(requestedId)) {
        return NextResponse.json({ error: "Identificador de título no válido" }, { status: 400, headers: PRIVATE_CATALOG_HEADERS });
      }
      let detailQuery = db.from("movies")
        .select(CATALOG_SELECT)
        .eq("id", requestedId)
        .eq("published", true);
      if (!isCatalogAdmin) {
        detailQuery = detailQuery
          .or(NON_ADMIN_RIGHTS_VISIBILITY_FILTER);
      }
      if (!hasPremiumAccess) {
        detailQuery = detailQuery.eq("requires_premium", false);
      }
      const { data: movie, error } = await detailQuery.maybeSingle();
      if (error) throw error;
      const row = movie || null;
      const metadata = row?.content_metadata && typeof row.content_metadata === "object" && !Array.isArray(row.content_metadata)
        ? row.content_metadata as Record<string, unknown>
        : null;
      const safeEmbedUrl = getSafeExternalEmbedUrl(metadata?.external_embed_url);
      const storageReference = parseNoirStorageReference(metadata);
      const hasDirectVideo = Boolean(getSafeVideoUrl(row?.video_url) || getSafeVideoUrl(row?.fallback_video_url) || storageReference?.kind === "video");
      const hasDirectAudio = Boolean(getSafeAudioUrl(row?.audio_url) || hasSafeAudioTrack(row?.audio_tracks) || storageReference?.kind === "audio");
      const hasInternalMedia = Boolean(row && (hasDirectVideo || hasDirectAudio || safeEmbedUrl));
      const blockedByApplicationRights = Boolean(row && shouldHidePlayableMediaForNonAdmin({
        metadata,
        hasPlayableMedia: hasInternalMedia,
        isAdmin: isCatalogAdmin,
      }));
      const visibleRow = blockedByApplicationRights ? null : row;
      const signedRows = visibleRow ? await attachSignedStorageMedia(db, [visibleRow]) : [];
      const responseRow = signedRows[0] ?? null;
      const hasExternalReader = Boolean(responseRow?.reader_url && !hasInternalMedia);
      return NextResponse.json({
        results: responseRow ? [responseRow] : [],
        total: responseRow ? 1 : 0,
        availableTotal: responseRow?.status === "available" ? 1 : 0,
        internalTotal: responseRow && hasInternalMedia ? 1 : 0,
        externalTotal: hasExternalReader ? 1 : 0,
        upcomingTotal: 0,
        pendingTotal: 0,
        page: 1,
        pageSize: 1,
        totalPages: responseRow ? 1 : 0,
      }, { headers: PRIVATE_CATALOG_HEADERS });
    }
    let query = db.from("movies")
      .select(CATALOG_SELECT, { count: "exact" })
      .eq("published", true);
    if (!isCatalogAdmin) {
      query = query
        .or(NON_ADMIN_RIGHTS_VISIBILITY_FILTER);
    }
    if (!hasPremiumAccess) {
      query = query.eq("requires_premium", false);
    }
    // Manga episodes with explicit sequence numbers must stay in reading order.
    // Metadata-only manga without an episode number follow the verified readers.
    if (type === "manga") {
      query = query
        .order("status", { ascending: true })
        .order("episode_number", { ascending: true, nullsFirst: false })
        .order("title", { ascending: true });
    // Series episodes must follow season and episode numbering, not popularity.
    } else if (type === "series" || type === "anime") {
      query = query
        .order("status", { ascending: true })
        // Keep each show's episodes together before sorting seasons and episode numbers.
        .order("title", { ascending: true })
        .order("season_number", { ascending: true, nullsFirst: false })
        .order("episode_number", { ascending: true, nullsFirst: false })
        .order("popularity", { ascending: false, nullsFirst: false });
    } else {
      query = query
        // Put genuinely playable titles before metadata-only records in the public catalogue.
        .order("status", { ascending: true })
        .order("popularity", { ascending: false, nullsFirst: false })
        .order("release_year", { ascending: false });
    }
    // Stable unique tie-breaker prevents records from moving between pages
    // when status, popularity, and release year are identical.
    query = query.order("id", { ascending: true });
    query = query.range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);
    if (type && allowedTypes.has(type)) query = query.eq("content_type", type);
    if (featureOnly) query = query.gte("runtime_minutes", 60);
    if (searchTerms.length) {
      // Turn punctuation and spaces into SQL LIKE wildcards so searches can
      // match titles whose stored punctuation differs from the user's query.
      const pattern = `%${searchTerms.join("%")}%`;
      query = query.or(`title.ilike.${pattern},synopsis.ilike.${pattern},genre.ilike.${pattern}`);
    }
    if (genre && genre !== "Todo") query = query.ilike("genre", `%${genre.replace(/[%_,]/g, " ")}%`);
    if (year && /^\d{4}$/.test(year)) query = query.eq("release_year", Number(year));
    if (language && /^[a-z]{2}$/.test(language)) query = query.eq("original_language", language);
    if (audio === "latin") query = query.eq("has_latin_spanish", true);
    if (audio === "spanish") query = query.overlaps("audio_languages", ["es", "es-ES", "es-419", "es-MX", "es-CO", "es-AR", "es-CL", "es-PE", "es-BO", "es-UY", "es-EC", "es-VE", "es-PY", "es-DO", "es-CR", "es-GT", "es-HN", "es-NI", "es-PA", "es-SV"]);
    if (playback === "internal") query = query.eq("status", "available").or(PLAYABLE_MEDIA_FILTER);
    if (playback === "external") query = query.eq("status", "available").is("video_url", null).is("fallback_video_url", null).is("audio_url", null).eq("has_playable_audio_track", false).not("reader_url", "is", null).is("content_metadata->>external_embed_url", null);
    if (playback === "soon") query = query.contains("content_metadata", { catalog_availability: "upcoming" });
    if (playback === "pending") query = query.contains("content_metadata", { catalog_availability: "source_pending" });
    // Count the filtered result set independently so an out-of-range page can
    // return an empty list instead of requesting an impossible PostgREST range.
    let totalQuery = db.from("movies")
      .select("id", { count: "exact", head: true })
      .eq("published", true);
    if (!isCatalogAdmin) {
      totalQuery = totalQuery
        .or(NON_ADMIN_RIGHTS_VISIBILITY_FILTER);
    }
    if (!hasPremiumAccess) {
      totalQuery = totalQuery.eq("requires_premium", false);
    }
    if (type && allowedTypes.has(type)) totalQuery = totalQuery.eq("content_type", type);
    if (featureOnly) totalQuery = totalQuery.gte("runtime_minutes", 60);
    if (searchTerms.length) {
      const pattern = `%${searchTerms.join("%")}%`;
      totalQuery = totalQuery.or(`title.ilike.${pattern},synopsis.ilike.${pattern},genre.ilike.${pattern}`);
    }
    if (genre && genre !== "Todo") totalQuery = totalQuery.ilike("genre", `%${genre.replace(/[%_,]/g, " ")}%`);
    if (year && /^\d{4}$/.test(year)) totalQuery = totalQuery.eq("release_year", Number(year));
    if (language && /^[a-z]{2}$/.test(language)) totalQuery = totalQuery.eq("original_language", language);
    if (audio === "latin") totalQuery = totalQuery.eq("has_latin_spanish", true);
    if (audio === "spanish") totalQuery = totalQuery.overlaps("audio_languages", ["es", "es-ES", "es-419", "es-MX", "es-CO", "es-AR", "es-CL", "es-PE", "es-BO", "es-UY", "es-EC", "es-VE", "es-PY", "es-DO", "es-CR", "es-GT", "es-HN", "es-NI", "es-PA", "es-SV"]);
    if (playback === "internal") totalQuery = totalQuery.eq("status", "available").or(PLAYABLE_MEDIA_FILTER);
    if (playback === "external") totalQuery = totalQuery.eq("status", "available").is("video_url", null).is("fallback_video_url", null).is("audio_url", null).eq("has_playable_audio_track", false).not("reader_url", "is", null).is("content_metadata->>external_embed_url", null);
    if (playback === "soon") totalQuery = totalQuery.contains("content_metadata", { catalog_availability: "upcoming" });
    if (playback === "pending") totalQuery = totalQuery.contains("content_metadata", { catalog_availability: "source_pending" });

    // Summary counts follow the selected format and are filtered by the same RLS
    // entitlement as results, so anonymous viewers cannot infer premium inventory.
    const countByStatus = (status: "available" | "soon") => {
      let countQuery = db.from("movies")
        .select("id", { count: "exact", head: true })
        .eq("published", true)
        .eq("status", status);
      if (!isCatalogAdmin) {
        countQuery = countQuery
          .or(NON_ADMIN_RIGHTS_VISIBILITY_FILTER);
      }
      if (!hasPremiumAccess) {
        countQuery = countQuery.eq("requires_premium", false);
      }
      if (type && allowedTypes.has(type)) countQuery = countQuery.eq("content_type", type);
      return countQuery;
    };
    const [totalResult, availableResult, internalResult, embedResult, externalResult, upcomingResult, pendingResult] = await Promise.all([
      totalQuery,
      countByStatus("available")
        .or([DIRECT_MEDIA_FILTER, "reader_url.not.is.null", SAFE_EXTERNAL_EMBED_FILTER].join(",")),
      countByStatus("available")
        .or(DIRECT_MEDIA_FILTER),
      countByStatus("available")
        .is("video_url", null)
        .is("fallback_video_url", null)
        .is("audio_url", null)
        .eq("has_playable_audio_track", false)
        .or(SAFE_EXTERNAL_EMBED_FILTER),
      countByStatus("available")
        .is("video_url", null)
        .is("fallback_video_url", null)
        .is("audio_url", null)
        .eq("has_playable_audio_track", false)
        .not("reader_url", "is", null)
        .is("content_metadata->>external_embed_url", null),
      countByStatus("soon")
        .contains("content_metadata", { catalog_availability: "upcoming" }),
      countByStatus("soon")
        .contains("content_metadata", { catalog_availability: "source_pending" }),
    ]);
    if (totalResult.error) throw totalResult.error;
    const total = totalResult.count || 0;
    const totalPages = Math.ceil(total / PAGE_SIZE);

    // Avoid sending an out-of-range PostgREST request when a client asks for
    // a page beyond the filtered total (for example, after catalog changes).
    let pageRows: NonNullable<Awaited<typeof query>["data"]> = [];
    if (page <= totalPages) {
      const pageResult = await query;
      if (pageResult.error) throw pageResult.error;
      const fetchedRows = pageResult.data || [];
      pageRows = isCatalogAdmin
        ? fetchedRows
        : fetchedRows.filter((candidate) => {
          const metadata = candidate.content_metadata && typeof candidate.content_metadata === "object" && !Array.isArray(candidate.content_metadata)
            ? candidate.content_metadata as Record<string, unknown>
            : null;
          const playable = Boolean(
            getSafeVideoUrl(candidate.video_url)
              || getSafeVideoUrl(candidate.fallback_video_url)
              || getSafeAudioUrl(candidate.audio_url)
              || hasSafeAudioTrack(candidate.audio_tracks)
              || getSafeExternalEmbedUrl(metadata?.external_embed_url)
              || Boolean(parseNoirStorageReference(metadata)),
          );
          return !shouldHidePlayableMediaForNonAdmin({
            metadata,
            hasPlayableMedia: playable,
            isAdmin: false,
          });
        });
      pageRows = await attachSignedStorageMedia(db, pageRows);
    }
    if (availableResult.error) throw availableResult.error;
    if (internalResult.error) throw internalResult.error;
    if (embedResult.error) throw embedResult.error;
    if (externalResult.error) throw externalResult.error;
    if (upcomingResult.error) throw upcomingResult.error;
    if (pendingResult.error) throw pendingResult.error;
    return NextResponse.json({
      results: pageRows,
      total,
      availableTotal: availableResult.count || 0,
      internalTotal: (internalResult.count || 0) + (embedResult.count || 0),
      externalTotal: externalResult.count || 0,
      upcomingTotal: upcomingResult.count || 0,
      pendingTotal: pendingResult.count || 0,
      page,
      pageSize: PAGE_SIZE,
      totalPages,
    }, { headers: PRIVATE_CATALOG_HEADERS });
  } catch (error) {
    console.error("Catalog API error", error);
    return NextResponse.json(
      { error: "No se pudo cargar el catálogo" },
      { status: 500, headers: PRIVATE_CATALOG_HEADERS },
    );
  }
}
