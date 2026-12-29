import { NextRequest, NextResponse } from "next/server";
import { isCatalogRangeExhaustedError } from "@/lib/catalog-page-range";
import { shouldReturnEmptyPublicAvailabilityPage } from "@/lib/catalog-availability-filter";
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
    const searchTerms = q.replace(/[(),.%_*&]/g, " ").trim().split(/\s+/).filter(Boolean);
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
        // Direct detail requests must enforce the same availability rule as
        // catalogue pages so a published-but-upcoming record cannot be opened
        // by guessing or reusing its UUID.
        detailQuery = detailQuery
          .eq("status", "available")
          .or(NON_ADMIN_RIGHTS_VISIBILITY_FILTER)
          .eq("has_catalog_language_coverage", true);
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
    // Upcoming and source-pending inventory is currently empty for public
    // viewers under the rights/language rules. Avoid querying tens of thousands
    // of unverified placeholders; admins can still review the complete inventory.
    if (shouldReturnEmptyPublicAvailabilityPage(isCatalogAdmin, playback)) {
      return NextResponse.json({
        results: [],
        page,
        pageSize: PAGE_SIZE,
        hasMore: false,
        total: null,
        totalPages: null,
        availableTotal: null,
        internalTotal: null,
        externalTotal: null,
        upcomingTotal: null,
        pendingTotal: null,
      }, { headers: PRIVATE_CATALOG_HEADERS });
    }

    // The public movie and series inventory has no eligible external-reader
    // entries. Keep the external filter bounded while admins retain full access.
    if (!isCatalogAdmin && (type === "series" || type === "movie") && playback === "external") {
      return NextResponse.json({
        results: [],
        page,
        pageSize: PAGE_SIZE,
        hasMore: false,
        total: null,
        totalPages: null,
        availableTotal: null,
        internalTotal: null,
        externalTotal: null,
        upcomingTotal: null,
        pendingTotal: null,
      }, { headers: PRIVATE_CATALOG_HEADERS });
    }

    let query = db.from("movies")
      .select(CATALOG_SELECT)
      .eq("published", true);
    if (!isCatalogAdmin) {
      query = query
        .or(NON_ADMIN_RIGHTS_VISIBILITY_FILTER)
        // Public video/audio inventory must meet the Latino-audio or Spanish-subtitle rule.
        // Reading formats are treated separately by the computed database field.
        .eq("has_catalog_language_coverage", true);
    }
    if (!hasPremiumAccess) {
      query = query.eq("requires_premium", false);
    }
    // Non-admin availability filters with no eligible inventory were
    // short-circuited above. All remaining public catalogue queries are limited
    // to genuinely available records before the language/rights filters run.
    if (!isCatalogAdmin) {
      query = query.eq("status", "available");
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
    query = query.range((page - 1) * PAGE_SIZE, (page - 1) * PAGE_SIZE + PAGE_SIZE);
    if (type && allowedTypes.has(type)) query = query.eq("content_type", type);
    if (featureOnly) query = query.gte("runtime_minutes", 60);
    if (searchTerms.length) {
      // Turn punctuation and spaces into SQL LIKE wildcards so searches can
      // match titles whose stored punctuation differs from the user's query.
      const pattern = `%${searchTerms.join("%")}%`;
      if (type === "manga") {
        // Manga catalogue searches are title-led. Avoid a broad OR over
        // synopsis and genre, which caused statement timeouts under RLS.
        query = query.ilike("title", pattern);
      } else {
        query = query.or(`title.ilike.${pattern},synopsis.ilike.${pattern},genre.ilike.${pattern}`);
      }
    }
    if (genre && genre !== "Todo") query = query.ilike("genre", `%${genre.replace(/[%_,]/g, " ")}%`);
    if (year && /^\d{4}$/.test(year)) query = query.eq("release_year", Number(year));
    if (language && /^[a-z]{2}$/.test(language)) query = query.eq("original_language", language);
    if (audio === "latin") query = query.eq("has_verified_latin_spanish_audio", true);
    if (audio === "spanish") query = query.eq("has_spanish_subtitle_track", true);
    if (playback === "internal") query = query.eq("status", "available").or(PLAYABLE_MEDIA_FILTER);
    if (playback === "external") query = query.is("video_url", null).is("fallback_video_url", null).is("audio_url", null).eq("has_playable_audio_track", false).not("reader_url", "is", null).is("content_metadata->>external_embed_url", null).is("content_metadata->>storage_path", null);
    if (playback === "soon") query = query.contains("content_metadata", { catalog_availability: "upcoming" });
    if (playback === "pending") query = query.contains("content_metadata", { catalog_availability: "source_pending" });
    // Fetch one sentinel row beyond the visible page. Counts on this complex
    // rights-filtered query were both expensive and inaccurate: planner
    // estimates could be smaller than the actual rows, making PostgREST reject
    // valid later-page ranges with HTTP 416.
    const pageResult = await query;
    if (pageResult.error) {
      if (isCatalogRangeExhaustedError(pageResult.error)) {
        // PostgREST PGRST103 means the requested page starts beyond the
        // filtered result set. Treat only this exact exhausted-range case as
        // an empty terminal page; all other query errors remain failures.
        return NextResponse.json({
          results: [],
          page,
          pageSize: PAGE_SIZE,
          hasMore: false,
          total: null,
          totalPages: null,
          availableTotal: null,
          internalTotal: null,
          externalTotal: null,
          upcomingTotal: null,
          pendingTotal: null,
          upcomingCountAvailable: false,
          pendingCountAvailable: false,
        }, { headers: PRIVATE_CATALOG_HEADERS });
      }
      throw pageResult.error;
    }
    const fetchedRows = pageResult.data || [];
    const hasMore = fetchedRows.length > PAGE_SIZE;
    const visibleRows = isCatalogAdmin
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
    const pageRows = visibleRows.slice(0, PAGE_SIZE);
    const signedRows = await attachSignedStorageMedia(db, pageRows);
    return NextResponse.json({
      results: signedRows,
      page,
      pageSize: PAGE_SIZE,
      hasMore,
      total: null,
      totalPages: null,
      availableTotal: null,
      internalTotal: null,
      externalTotal: null,
      upcomingTotal: null,
      pendingTotal: null,
      upcomingCountAvailable: false,
      pendingCountAvailable: false,
    }, { headers: PRIVATE_CATALOG_HEADERS });
  } catch (error) {
    console.error("Catalog API error", error);
    return NextResponse.json(
      { error: "No se pudo cargar el catálogo" },
      { status: 500, headers: PRIVATE_CATALOG_HEADERS },
    );
  }
}
