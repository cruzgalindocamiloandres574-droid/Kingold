"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { createBrowserClient } from "@supabase/ssr";
import { getSafeExternalEmbedUrl } from "@/lib/safe-external-embed";
import { getSafeAudioUrl, getSafeVideoUrl } from "@/lib/safe-media-url";
import { hasPremiumEntitlement } from "@/lib/premium-entitlement";
import { getSafeExternalPageUrl } from "@/lib/safe-external-page-url";

type Movie = {
  id: string; title: string; genre: string | null; release_year: number | null;
  poster_url: string | null; status: string; content_type: string;
  video_url: string | null; fallback_video_url: string | null; audio_url: string | null;
  audio_tracks: unknown; reader_url: string | null; content_metadata: Record<string, unknown> | null;
  requires_premium: boolean | null;
};
type FavoriteRow = { movie_id: string; created_at: string };
type ProgressRow = { movie_id: string; seconds_watched: number; track_index: number; updated_at: string };
type ContinueItem = ProgressRow & { movie: Movie };

function hasMedia(movie: Movie) {
  const tracks = Array.isArray(movie.audio_tracks) ? movie.audio_tracks : [];
  const hasSafeAudioTrack = tracks.some((value) => {
    if (!value || typeof value !== "object" || Array.isArray(value)) return false;
    return Boolean(getSafeAudioUrl((value as Record<string, unknown>).url));
  });
  return Boolean(
    getSafeVideoUrl(movie.video_url)
    || getSafeVideoUrl(movie.fallback_video_url)
    || getSafeAudioUrl(movie.audio_url)
    || hasSafeAudioTrack
    || getSafeExternalEmbedUrl(movie.content_metadata?.external_embed_url)
  );
}
function watchUrl(movieId: string, trackIndex = 0) {
  return "/?watch=" + encodeURIComponent(movieId) + "&track=" + encodeURIComponent(String(trackIndex)) + "#catalogo";
}

export default function MyLibraryPage() {
  const [supabase] = useState(() => {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    return url && key ? createBrowserClient(url, key) : null;
  });
  const [email, setEmail] = useState("");
  const [favorites, setFavorites] = useState<Movie[]>([]);
  const [continueWatching, setContinueWatching] = useState<ContinueItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [removingId, setRemovingId] = useState<string | null>(null);
  const [message, setMessage] = useState("");

  const loadLibrary = useCallback(async () => {
    if (!supabase) { setMessage("No está disponible la conexión con la biblioteca."); setLoading(false); return; }
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      window.location.assign("/login?next=" + encodeURIComponent("/mi-lista"));
      return;
    }
    setEmail(user.email || "");
    const [favoriteResult, progressResult, subscriptionResult] = await Promise.all([
      supabase.from("user_library").select("movie_id,created_at").eq("user_id", user.id).order("created_at", { ascending: false }),
      supabase.from("watch_progress").select("movie_id,seconds_watched,track_index,updated_at").eq("user_id", user.id).order("updated_at", { ascending: false }).limit(30),
      supabase.from("subscriptions").select("status,current_period_end").eq("user_id", user.id).in("status", ["active", "trialing"]),
    ]);
    if (favoriteResult.error) throw favoriteResult.error;
    if (progressResult.error) throw progressResult.error;
    // A failed subscription lookup must not reveal saved Premium media.
    const hasPremiumAccess = !subscriptionResult.error && hasPremiumEntitlement(subscriptionResult.data);
    const favoriteRows = (favoriteResult.data || []) as FavoriteRow[];
    const progressRows = (progressResult.data || []) as ProgressRow[];
    const ids = Array.from(new Set([...favoriteRows.map((row) => row.movie_id), ...progressRows.map((row) => row.movie_id)]));
    const movieResult = ids.length
      ? await supabase.from("movies").select("id,title,genre,release_year,poster_url,status,content_type,video_url,fallback_video_url,audio_url,audio_tracks,reader_url,content_metadata,requires_premium").in("id", ids).eq("published", true)
      : { data: [], error: null };
    if (movieResult.error) throw movieResult.error;
    const movieRows = ((movieResult.data || []) as Movie[])
      .map((movie) => ({ ...movie, poster_url: getSafeExternalPageUrl(movie.poster_url) ?? null }))
      .filter((movie) => !movie.requires_premium || hasPremiumAccess);
    const movieById = new Map(movieRows.map((movie) => [movie.id, movie]));
    setFavorites(favoriteRows.flatMap((row) => {
      const movie = movieById.get(row.movie_id);
      return movie ? [movie] : [];
    }));
    setContinueWatching(progressRows.flatMap((row) => {
      const movie = movieById.get(row.movie_id);
      return movie && movie.status === "available" && hasMedia(movie) && Number(row.seconds_watched) > 0 ? [{ ...row, movie }] : [];
    }));
    setLoading(false);
  }, [supabase]);

  useEffect(() => {
    let active = true;
    void loadLibrary().catch(() => {
      if (active) { setMessage("No se pudo cargar tu biblioteca. Actualiza la página para volver a intentarlo."); setLoading(false); }
    });
    return () => { active = false; };
  }, [loadLibrary]);

  const removeFavorite = useCallback(async (movieId: string) => {
    if (!supabase || removingId) return;
    setRemovingId(movieId); setMessage("");
    try {
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      if (authError || !user) throw new Error("Tu sesión ya no está disponible.");
      const { error } = await supabase.from("user_library").delete().eq("user_id", user.id).eq("movie_id", movieId);
      if (error) throw error;
      setFavorites((current) => current.filter((movie) => movie.id !== movieId));
      setMessage("Título eliminado de Mi lista.");
    } catch { setMessage("No se pudo quitar el título. Vuelve a intentarlo."); }
    finally { setRemovingId(null); }
  }, [supabase, removingId]);

  const formatTime = (seconds: number) => {
    const safe = Math.max(0, Math.floor(Number(seconds) || 0));
    return Math.floor(safe / 60) + ":" + String(safe % 60).padStart(2, "0");
  };

  return (
    <main className="section" style={{ maxWidth: 1120, margin: "0 auto" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 16, flexWrap: "wrap" }}>
        <Link href="/">← NOIR VAULT</Link><Link href="/cuenta">MI CUENTA ↗</Link>
      </div>
      <small>NOIR VAULT / TU ESPACIO</small>
      <h1>Mi biblioteca</h1>
      <p>Tu lista personal y los títulos que puedes continuar viendo.</p>
      <p style={{ opacity: .7, fontSize: 12 }}>Sesión: {email || "verificando…"}</p>
      {message && <p role="status" aria-live="polite">{message}</p>}
      {loading ? <p role="status">Cargando tu biblioteca…</p> : (
        <>
          <section style={{ marginTop: 30 }}>
            <div style={{ display: "flex", alignItems: "end", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
              <div><small>GUARDADOS</small><h2 style={{ margin: "8px 0 0" }}>Mi lista <span style={{ opacity: .6, fontSize: 14 }}>({favorites.length})</span></h2></div>
              <Link className="btn" href="/#catalogo">EXPLORAR CATÁLOGO</Link>
            </div>
            {favorites.length ? (
              <div className="libraryGrid">{favorites.map((movie) => (
                <article className="libraryCard" key={movie.id}>
                  {movie.poster_url ? <Image src={movie.poster_url} alt={"Póster de " + movie.title} width={360} height={540} unoptimized /> : <div className="libraryPosterFallback" aria-hidden="true">{movie.title.slice(0, 2).toUpperCase()}</div>}
                  <strong>{movie.title}</strong><small>{movie.release_year || "Año sin confirmar"} · {movie.genre || movie.content_type}</small>
                  <div className="libraryCardActions">
                    {movie.status === "available" && (hasMedia(movie) || movie.reader_url) ? <Link className="btn" href={watchUrl(movie.id)}>ABRIR ↗</Link> : <span className="btn" aria-disabled="true">EN PREPARACIÓN</span>}
                    <button className="btn" type="button" disabled={removingId === movie.id} onClick={() => void removeFavorite(movie.id)}>{removingId === movie.id ? "QUITANDO…" : "QUITAR"}</button>
                  </div>
                </article>
              ))}</div>
            ) : <p style={{ padding: 20, border: "1px solid #39332a", borderRadius: 8 }}>Todavía no has guardado títulos. Explora el catálogo y pulsa el corazón de una ficha para crear tu lista.</p>}
          </section>
          <section style={{ marginTop: 42 }}>
            <small>ACTIVIDAD RECIENTE</small>
            <h2 style={{ margin: "8px 0 0" }}>Continuar viendo <span style={{ opacity: .6, fontSize: 14 }}>({continueWatching.length})</span></h2>
            {continueWatching.length ? (
              <div style={{ display: "grid", gap: 12, marginTop: 18 }}>{continueWatching.map((item) => (
                <article key={item.movie_id} style={{ display: "flex", alignItems: "center", gap: 16, padding: 14, border: "1px solid #39332a", borderRadius: 8, flexWrap: "wrap" }}>
                  {item.movie.poster_url && <Image src={item.movie.poster_url} alt="" width={64} height={88} unoptimized style={{ width: 64, height: 88, objectFit: "cover", borderRadius: 5 }} />}
                  <div style={{ flex: 1, minWidth: 180 }}><strong>{item.movie.title}</strong><p style={{ margin: "5px 0", opacity: .7 }}>Guardado hasta {formatTime(item.seconds_watched)}</p><small>{new Date(item.updated_at).toLocaleDateString("es-CO", { dateStyle: "medium" })}</small></div>
                  <Link className="btn" href={watchUrl(item.movie_id, item.track_index)}>CONTINUAR ↗</Link>
                </article>
              ))}</div>
            ) : <p style={{ opacity: .75 }}>Cuando inicies una reproducción con tu cuenta, guardaremos aquí su posición para que puedas continuar después.</p>}
          </section>
        </>
      )}
    </main>
  );
}
