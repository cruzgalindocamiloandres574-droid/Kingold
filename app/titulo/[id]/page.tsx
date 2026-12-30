import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getSafeAudioUrl, getSafeVideoUrl } from "@/lib/safe-media-url";
import { getSafeExternalEmbedUrl } from "@/lib/safe-external-embed";
import { shouldHidePlayableMediaForNonAdmin } from "@/lib/catalog-rights-visibility";
import { shouldHideUnavailableTitleDetail } from "@/lib/catalog-availability-filter";
import { hasPremiumEntitlementForUser } from "@/lib/supabase/premium-entitlement";
import { getSafeExternalPageUrl } from "@/lib/safe-external-page-url";
import { shouldHidePremiumContent } from "@/lib/premium-entitlement";
import { isPublicProductionContext } from "@/lib/robots-policy";
import { parseNoirStorageReference, signNoirStorageMedia } from "@/lib/supabase/noir-media-signing";

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const CONTENT_LABELS: Record<string, string> = {
  movie: "Películas",
  series: "Series",
  anime: "Anime",
  manga: "Manga",
  podcast: "Podcasts",
  documentary: "Documentales",
  audiobook: "Audiolibros",
  concert: "Películas de concierto",
  short: "Cortometrajes",
};

type CatalogMovie = {
  id: string;
  title: string;
  synopsis: string | null;
  genre: string | null;
  release_year: number | null;
  duration: string | null;
  runtime_minutes: number | null;
  poster_url: string | null;
  video_url: string | null;
  fallback_video_url: string | null;
  audio_url: string | null;
  reader_url: string | null;
  content_type: string | null;
  season_count: number | null;
  episode_count: number | null;
  chapter_count: number | null;
  content_metadata: Record<string, unknown> | null;
  creator: string | null;
  license: string | null;
  credit: string | null;
  catalog_source: string | null;
  status: string | null;
  original_language: string | null;
  audio_languages: string[] | null;
  audio_tracks: unknown[] | null;
  has_latin_spanish: boolean | null;
  requires_premium: boolean | null;
};

const CATALOG_SELECT = "id,title,synopsis,genre,release_year,duration,runtime_minutes,poster_url,video_url,fallback_video_url,audio_url,reader_url,content_type,season_count,episode_count,chapter_count,content_metadata,creator,license,credit,catalog_source,status,original_language,audio_languages,audio_tracks,has_latin_spanish,requires_premium";

function safeHttpsUrl(value: unknown) {
  return getSafeExternalPageUrl(value) ?? null;
}

const LATIN_SPANISH_LANGUAGE = /^es-(?:419|MX|CO|AR|CL|PE|VE|EC|BO|PY|UY|CR|GT|HN|SV|NI|PA|CU|DO|PR)$/i;

function hasVerifiedLatinSpanishTrack(movie: CatalogMovie) {
  return Array.isArray(movie.audio_tracks) && movie.audio_tracks.some((candidate) => {
    if (!candidate || typeof candidate !== "object" || Array.isArray(candidate)) return false;
    const track = candidate as Record<string, unknown>;
    return track.verified === true
      && typeof track.language === "string"
      && LATIN_SPANISH_LANGUAGE.test(track.language)
      && Boolean(getSafeAudioUrl(track.url));
  });
}

function hasProviderDeclaredLatinSpanish(movie: CatalogMovie) {
  return Array.isArray(movie.audio_languages)
    && movie.audio_languages.some((language) => typeof language === "string" && LATIN_SPANISH_LANGUAGE.test(language));
}

async function getCatalogMovie(id: string): Promise<CatalogMovie | null> {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  let isAdmin = false;

  if (user && !authError) {
    const profile = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .maybeSingle();
    isAdmin = !profile.error && profile.data?.role === "admin";
  }

  let detailQuery = supabase
    .from("movies")
    .select(CATALOG_SELECT)
    .eq("id", id)
    .eq("published", true);
  if (!isAdmin) detailQuery = detailQuery.eq("status", "available");
  const { data, error } = await detailQuery.maybeSingle();
  if (error) throw new Error("No se pudo consultar la ficha del catálogo.", { cause: error });

  const movie = (data ?? null) as CatalogMovie | null;
  if (movie && shouldHideUnavailableTitleDetail(isAdmin, movie.status)) return null;
  let hasPremiumAccess = isAdmin;
  if (movie?.requires_premium && !isAdmin && user && !authError) {
    hasPremiumAccess = await hasPremiumEntitlementForUser(user.id);
  }
  if (movie && shouldHidePremiumContent(movie.requires_premium, hasPremiumAccess)) {
    return null;
  }
  if (
    movie
    && shouldHidePlayableMediaForNonAdmin({
      metadata: movie.content_metadata,
      hasPlayableMedia: hasPlayableMedia(movie),
      isAdmin,
    })
  ) {
    return null;
  }
  if (movie) {
    const signed = await signNoirStorageMedia(supabase, movie.content_metadata);
    if (signed?.kind === "video") return { ...movie, video_url: signed.url };
    if (signed?.kind === "audio") return { ...movie, audio_url: signed.url };
  }
  return movie;
}

function hasPlayableMedia(movie: CatalogMovie) {
  const metadata = movie.content_metadata ?? {};
  const validAudioTrack = Array.isArray(movie.audio_tracks) && movie.audio_tracks.some((track) => {
    if (!track || typeof track !== "object" || Array.isArray(track)) return false;
    return Boolean(getSafeAudioUrl((track as Record<string, unknown>).url));
  });
  return Boolean(
    getSafeVideoUrl(movie.video_url)
      || getSafeVideoUrl(movie.fallback_video_url)
      || getSafeAudioUrl(movie.audio_url)
      || validAudioTrack
      || getSafeExternalEmbedUrl(metadata.external_embed_url)
      || Boolean(parseNoirStorageReference(metadata)),
  );
}

function statusLabel(movie: CatalogMovie) {
  if (movie.status === "available" && hasPlayableMedia(movie)) return "DISPONIBLE";
  if (movie.content_metadata?.catalog_availability === "upcoming") return "PRÓXIMAMENTE";
  if (safeHttpsUrl(movie.reader_url)) return "FUENTE OFICIAL EXTERNA";
  return "EN PREPARACIÓN";
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  if (!UUID_PATTERN.test(id)) {
    return { robots: { index: false, follow: false } };
  }
  const movie = await getCatalogMovie(id);
  if (!movie) {
    return { robots: { index: false, follow: false } };
  }
  const description = (movie.synopsis || "").slice(0, 200) || "Ficha de contenido en NOIR VAULT.";
  const poster = safeHttpsUrl(movie.poster_url);
  return {
    title: `${movie.title} — NOIR VAULT`,
    description,
    alternates: { canonical: `/titulo/${movie.id}` },
    robots: isPublicProductionContext(process.env.VERCEL_ENV, process.env.CONTEXT)
      ? { index: true, follow: true }
      : { index: false, follow: false },
    openGraph: {
      url: `/titulo/${movie.id}`,
      title: `${movie.title} — NOIR VAULT`,
      description,
      siteName: "NOIR VAULT",
      type: "website",
      locale: "es_CO",
      ...(poster ? { images: [{ url: poster, alt: `Póster de ${movie.title}` }] } : {}),
    },
  };
}

export default async function TitlePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!UUID_PATTERN.test(id)) notFound();
  const movie = await getCatalogMovie(id);
  if (!movie) notFound();

  const available = movie.status === "available" && hasPlayableMedia(movie);
  const readerUrl = safeHttpsUrl(movie.reader_url);
  const metadata = movie.content_metadata ?? {};
  const licensePageUrl = safeHttpsUrl(metadata.license_url);
  const sourcePageUrl = safeHttpsUrl(movie.catalog_source ?? metadata.source_page_url);
  const subtitleNote = typeof metadata.subtitle_note === "string" ? metadata.subtitle_note : null;
  const subtitleCredit = typeof metadata.subtitle_credit === "string" ? metadata.subtitle_credit : null;
  const attributionRequirement = typeof metadata.attribution_requirement === "string" ? metadata.attribution_requirement : null;
  const contentAdvisory = typeof metadata.content_advisory === "string" ? metadata.content_advisory : null;
  const ageGuidance = typeof metadata.age_guidance === "string" ? metadata.age_guidance : null;
  const externalEmbedUrl = getSafeExternalEmbedUrl(metadata.external_embed_url);
  const typeLabel = CONTENT_LABELS[movie.content_type || "movie"] || "Catálogo";
  const duration = movie.duration || (movie.runtime_minutes ? movie.runtime_minutes + " min" : null);
  const displayLanguage = movie.content_type === "manga"
    && typeof metadata.edition_language === "string"
    ? metadata.edition_language === "es-MX"
      ? "EDICIÓN EN ESPAÑOL MEXICANO"
      : "EDICIÓN " + metadata.edition_language.toUpperCase()
    : movie.original_language ? movie.original_language.toUpperCase() : null;
  const format = [
    movie.release_year || "Año sin confirmar",
    movie.genre,
    duration,
    displayLanguage,
  ].filter(Boolean).join(" · ");
  const structure = [
    movie.season_count ? movie.season_count + (movie.season_count === 1 ? " temporada" : " temporadas") : null,
    movie.episode_count ? movie.episode_count + (movie.episode_count === 1 ? " episodio" : " episodios") : null,
    movie.chapter_count ? movie.chapter_count + (movie.chapter_count === 1 ? " capítulo" : " capítulos") : null,
  ].filter(Boolean).join(" · ");

  return (
    <main className="section" style={{ maxWidth: 1120, margin: "0 auto" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 16, flexWrap: "wrap" }}>
        <Link href="/">← NOIR VAULT</Link>
        <span style={{ display: "flex", gap: 16, flexWrap: "wrap" }}>
          <Link href="/mi-lista">MI LISTA</Link>
          <Link href="/cuenta">MI CUENTA ↗</Link>
        </span>
      </div>
      <small>NOIR VAULT / {typeLabel.toUpperCase()}</small>
      <h1>{movie.title}</h1>
      <p style={{ opacity: .75 }}>{format}</p>
      <p style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 12 }}>
        <strong style={available ? { color: "#9db98a" } : { color: "#b09a6a" }}>{statusLabel(movie)}</strong>
        {movie.requires_premium && <span className="premium">MEMBRESÍA PREMIUM</span>}
        {hasVerifiedLatinSpanishTrack(movie)
          ? <span>AUDIO LATINO VERIFICADO</span>
          : hasProviderDeclaredLatinSpanish(movie)
            ? <span>ESPAÑOL LATINO INDICADO POR FUENTE</span>
            : null}
      </p>
      <div className="titleDetailGrid">
        <div>
          {safeHttpsUrl(movie.poster_url) ? (
            <Image src={safeHttpsUrl(movie.poster_url)!} alt={`Póster de ${movie.title}`} width={360} height={540} unoptimized style={{ width: "100%", height: "auto", borderRadius: 8 }} />
          ) : (
            <div aria-hidden="true" style={{ aspectRatio: "2 / 3", display: "grid", placeItems: "center", border: "1px solid #39332a", borderRadius: 8, fontSize: 42 }}>{movie.title.slice(0, 2).toUpperCase()}</div>
          )}
        </div>
        <div style={{ display: "grid", gap: 18 }}>
          {available ? (
            <>
              <Link className="btn" href={`/?watch=${movie.id}`}>REPRODUCIR EN NOIR VAULT ↗</Link>
              {movie.requires_premium && <p style={{ opacity: .7, fontSize: 13 }}>Este título está reservado a la membresía Premium. Inicia sesión para comprobar tu acceso.</p>}
            </>
          ) : readerUrl ? (
            <a className="btn" href={readerUrl} target="_blank" rel="noreferrer">{movie.content_type === "manga" ? "ABRIR LECTOR OFICIAL ↗" : movie.content_type === "podcast" ? "ABRIR PÁGINA DEL PODCAST ↗" : "VER PÁGINA OFICIAL ↗"}</a>
          ) : (
            <>
              <span className="btn" aria-disabled="true">EN PREPARACIÓN</span>
              <p style={{ opacity: .7, fontSize: 13 }}>Todavía no contamos con una fuente verificada y autorizada para reproducir este título dentro de NOIR VAULT.</p>
            </>
          )}
          {externalEmbedUrl && !available && (
            <a className="btn" href={externalEmbedUrl} target="_blank" rel="noreferrer">VER EN SU FUENTE OFICIAL ↗</a>
          )}
          {movie.synopsis && <p style={{ lineHeight: 1.7 }}>{movie.synopsis}</p>}
          {structure && <p style={{ opacity: .75 }}>{structure}</p>}
          {contentAdvisory && <p style={{ opacity: .75 }}><strong>Advertencia de contenido:</strong> {contentAdvisory}</p>}
          {ageGuidance && <p style={{ opacity: .75 }}><strong>Orientación de edad:</strong> {ageGuidance}</p>}
          {(Array.isArray(movie.audio_languages) && movie.audio_languages.length > 0) && (
            <p style={{ opacity: .75 }}><strong>Idiomas de audio:</strong> {movie.audio_languages.join(", ")}</p>
          )}
          {subtitleNote && <p style={{ opacity: .75 }}><strong>Subtítulos:</strong> {subtitleNote}</p>}
          {subtitleCredit && <p style={{ opacity: .6, fontSize: 12 }}>{subtitleCredit}</p>}
          <div className="attributionBlock">
            <strong>CRÉDITOS Y LICENCIA</strong>
            <span>{movie.creator || "Autoría por confirmar"}{movie.credit ? ` · ${movie.credit}` : ""}</span>
            <span>{movie.license || "Licencia por confirmar"}</span>
            {attributionRequirement && <span><strong>Atribución requerida:</strong> {attributionRequirement}</span>}
            {licensePageUrl && <a href={licensePageUrl} target="_blank" rel="noreferrer">LEER LICENCIA ↗</a>}
            {sourcePageUrl && <a href={sourcePageUrl} target="_blank" rel="noreferrer">ARCHIVO Y FUENTE ↗</a>}
          </div>
        </div>
      </div>
    </main>
  );
}
