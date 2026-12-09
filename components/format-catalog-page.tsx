import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";

export type FormatDefinition = {
  type: string;
  slug: string;
  label: string;
  eyebrow: string;
  description: string;
};

export const FORMATS: FormatDefinition[] = [
  { type: "movie", slug: "peliculas", label: "Películas", eyebrow: "CINE", description: "Largometrajes y cortometrajes con fuentes verificadas y derechos comprobados." },
  { type: "series", slug: "series", label: "Series", eyebrow: "SERIES", description: "Series organizadas por temporadas y episodios." },
  { type: "anime", slug: "anime", label: "Anime", eyebrow: "ANIME", description: "Animación japonesa y otras escuelas de animación." },
  { type: "manga", slug: "manga", label: "Manga", eyebrow: "MANGA", description: "Manga para leer desde fuentes y lectores oficiales." },
  { type: "podcast", slug: "podcasts", label: "Podcasts", eyebrow: "PODCAST", description: "Conversaciones, cultura y ficción sonora." },
  { type: "documentary", slug: "documentales", label: "Documentales", eyebrow: "DOCS", description: "Historias reales, ciencia, cultura y naturaleza." },
  { type: "audiobook", slug: "audiolibros", label: "Audiolibros", eyebrow: "BOOKS", description: "Literatura narrada y libros en audio." },
  { type: "concert", slug: "conciertos", label: "Conciertos", eyebrow: "LIVE", description: "Música en directo y sesiones especiales." },
  { type: "short", slug: "cortometrajes", label: "Cortometrajes", eyebrow: "SHORTS", description: "Piezas breves, experimentales y de autor." },
];

export function formatBySlug(slug: string) {
  return FORMATS.find((item) => item.slug === slug) ?? null;
}

export function formatByType(type: string) {
  return FORMATS.find((item) => item.type === type) ?? null;
}

const PAGE_SIZE = 24;
const MAX_PAGE = 500;

const CATALOG_SELECT = "id,title,genre,release_year,runtime_minutes,poster_url,content_type,content_metadata,status";

function clampPage(value: unknown) {
  const page = Number(value);
  return Number.isInteger(page) && page >= 1 ? Math.min(page, MAX_PAGE) : 1;
}

function statusBadge(movie: Record<string, unknown>) {
  if (movie.status === "available") return { text: "DISPONIBLE", tone: "#9db98a" };
  const metadata = movie.content_metadata && typeof movie.content_metadata === "object" && !Array.isArray(movie.content_metadata)
    ? movie.content_metadata as Record<string, unknown>
    : {};
  if (metadata.catalog_availability === "upcoming") return { text: "PRÓXIMAMENTE", tone: "#b09a6a" };
  return { text: "EN PREPARACIÓN", tone: "#8d8578" };
}

export async function formatMetadata(def: FormatDefinition, rawPage: unknown): Promise<Metadata> {
  const page = clampPage(rawPage);
  const canonical = page > 1 ? `/${def.slug}?page=${page}` : `/${def.slug}`;
  const title = `${def.label} — NOIR VAULT`;
  return {
    title,
    description: def.description,
    alternates: { canonical },
    robots: { index: true, follow: true },
    openGraph: {
      url: canonical,
      title,
      description: def.description,
      siteName: "NOIR VAULT",
      type: "website",
      locale: "es_CO",
    },
  };
}

type RouteContext = { searchParams: Promise<{ page?: string }> };

export default async function FormatCatalogPage({ def, searchParams }: { def: FormatDefinition } & RouteContext) {
  const { page: rawPage } = await searchParams;
  const page = clampPage(rawPage);

  let movies: Record<string, unknown>[] = [];
  let total = 0;
  let totalPages = 1;
  let catalogUnavailable = false;
  try {
    const supabase = await createClient();
    const from = (page - 1) * PAGE_SIZE;
    const { data, count, error } = await supabase
      .from("movies")
      .select(CATALOG_SELECT, { count: "exact" })
      .eq("published", true)
      .eq("content_type", def.type)
      .order("status", { ascending: true })
      .order("popularity", { ascending: false, nullsFirst: false })
      .order("release_year", { ascending: false })
      .order("id", { ascending: true })
      .range(from, from + PAGE_SIZE - 1);
    if (error) throw new Error(error.message);
    movies = (data || []) as Record<string, unknown>[];
    total = Number(count || 0);
    totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  } catch {
    catalogUnavailable = true;
  }

  const pageLink = (target: number) => (target > 1 ? `/${def.slug}?page=${target}` : `/${def.slug}`);

  return (
    <main className="section" style={{ maxWidth: 1120, margin: "0 auto" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 16, flexWrap: "wrap" }}>
        <Link href="/">← NOIR VAULT</Link>
        <span style={{ display: "flex", gap: 16, flexWrap: "wrap" }}>
          <Link href="/mi-lista">MI LISTA</Link>
          <Link href="/cuenta">MI CUENTA ↗</Link>
        </span>
      </div>
      <small>NOIR VAULT / {def.eyebrow}</small>
      <h1>{def.label}</h1>
      <p style={{ opacity: .75, maxWidth: 640 }}>{def.description}</p>
      {!catalogUnavailable && <p style={{ opacity: .6, fontSize: 12 }}>{total.toLocaleString("es-CO")} títulos en esta sección · solo se muestran fichas publicadas.</p>}

      {catalogUnavailable ? (
        <p role="alert" style={{ padding: 20, border: "1px solid #39332a", borderRadius: 8 }}>
          <strong>CATÁLOGO SIN CONEXIÓN.</strong> No pudimos consultar esta sección en este momento. No significa que esté vacía; revisa tu conexión e inténtalo de nuevo.
        </p>
      ) : movies.length === 0 ? (
        <p style={{ padding: 20, border: "1px solid #39332a", borderRadius: 8 }}>
          Todavía no hay títulos publicados en esta sección. Cuando la biblioteca crezca, aparecerán aquí.
        </p>
      ) : (
        <>
          <div className="libraryGrid" style={{ marginTop: 24 }}>
            {movies.map((movie) => {
              const badge = statusBadge(movie);
              const id = String(movie.id);
              const title = String(movie.title || "Sin título");
              const meta = [movie.release_year || null, movie.genre || null].filter(Boolean).join(" · ");
              return (
                <article className="libraryCard" key={id}>
                  {movie.poster_url
                    ? <Image src={String(movie.poster_url)} alt={`Póster de ${title}`} width={360} height={540} unoptimized />
                    : <div className="libraryPosterFallback" aria-hidden="true">{title.slice(0, 2).toUpperCase()}</div>}
                  <strong>{title}</strong>
                  <small>{meta || "Año y género sin confirmar"}</small>
                  <small style={{ color: badge.tone }}>{badge.text}</small>
                  <div className="libraryCardActions">
                    <Link className="btn" href={`/titulo/${id}`}>VER FICHA</Link>
                  </div>
                </article>
              );
            })}
          </div>
          {totalPages > 1 && (
            <nav className="catalogPagination" aria-label="Paginación de la sección" style={{ marginTop: 28 }}>
              {page > 1 ? <Link href={pageLink(page - 1)} rel="prev">← ANTERIORES</Link> : <span aria-disabled="true">← ANTERIORES</span>}
              <span>PÁGINA {page} DE {totalPages}</span>
              {page < totalPages ? <Link href={pageLink(page + 1)} rel="next">SIGUIENTES →</Link> : <span aria-disabled="true">SIGUIENTES →</span>}
            </nav>
          )}
        </>
      )}

      <p style={{ marginTop: 36, display: "flex", gap: 14, flexWrap: "wrap" }}>
        {FORMATS.filter((item) => item.type !== def.type).map((item) => (
          <Link key={item.slug} href={`/${item.slug}`} style={{ fontSize: 11, letterSpacing: 1 }}>{item.label.toUpperCase()}</Link>
        ))}
      </p>
    </main>
  );
}
