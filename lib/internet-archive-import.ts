export const INTERNET_ARCHIVE_IMPORT_BATCH_SIZE = 20;
export const INTERNET_ARCHIVE_COLLECTION = "prelinger";
// A single catalogue programme cannot reasonably exceed 24 hours. Larger values
// from Archive.org metadata can be byte counts or malformed provider fields.
export const INTERNET_ARCHIVE_MAX_RUNTIME_SECONDS = 24 * 60 * 60;

export function getInternetArchiveImportSourceKey(
  section: "documentary" | "short",
  mode: "normal" | "backfill" = "normal",
): string {
  if (mode === "backfill" && section !== "short") {
    throw new Error("La recuperación histórica solo está habilitada para cortometrajes.");
  }
  return "internet_archive_prelinger_" + section + (mode === "backfill" ? "_backfill_v1" : "");
}
export const INTERNET_ARCHIVE_PUBLIC_SEARCH_URL = "https://archive.org/advancedsearch.php";
export const INTERNET_ARCHIVE_METADATA_URL = "https://archive.org/metadata/";

export type InternetArchiveRecord = {
  identifier?: unknown;
  title?: unknown;
  licenseurl?: unknown;
  creator?: unknown;
  date?: unknown;
  year?: unknown;
  description?: unknown;
  runtime?: unknown;
  subject?: unknown;
  collection?: unknown;
};

export type InternetArchiveCatalogRow = {
  title: string;
  synopsis: string;
  genre: string;
  release_year: number | null;
  duration: string | null;
  runtime_minutes: number | null;
  art: string;
  creator: string | null;
  license: string;
  credit: string;
  catalog_source: string;
  reader_url: string;
  video_url: null;
  audio_url: null;
  poster_url: null;
  content_type: "documentary" | "short";
  content_metadata: Record<string, unknown>;
  published: false;
  status: "soon";
  requires_premium: false;
  audio_tracks: unknown[];
  subtitle_tracks: unknown[];
  audio_languages: string[];
  has_latin_spanish: false;
};

export type InternetArchiveSearchPage = {
  docs: InternetArchiveRecord[];
  total: number;
};

/**
 * Validate provider pagination before writing any catalogue rows. A short page
 * is only terminal when the provider total has actually been reached; otherwise
 * keep the checkpoint unchanged so a transient/truncated response can retry.
 */
export function getInternetArchivePageProgress(
  offset: number,
  page: InternetArchiveSearchPage,
  batchSize = INTERNET_ARCHIVE_IMPORT_BATCH_SIZE,
): { nextOffset: number; complete: boolean } {
  if (!Number.isSafeInteger(offset) || offset < 0) {
    throw new Error("El desplazamiento de Internet Archive no es válido.");
  }
  if (!Number.isSafeInteger(page.total) || page.total < 0) {
    throw new Error("El total de Internet Archive no es válido.");
  }
  if (!Number.isSafeInteger(batchSize) || batchSize < 1) {
    throw new Error("El tamaño del lote de Internet Archive no es válido.");
  }

  const nextOffset = offset + page.docs.length;
  const complete = nextOffset >= page.total;
  if (!complete && page.docs.length < batchSize) {
    throw new Error(
      "Internet Archive devolvió una página parcial antes del final del catálogo; se conserva el checkpoint para reintentar.",
    );
  }
  return { nextOffset, complete };
}

/**
 * Short-film imports also retain records whose runtime is unknown so that
 * the admin runtime-review queue can classify them later. These rows remain
 * unpublished and are never treated as playable media.
 */
export function shouldIncludeInternetArchiveRowForSection(
  row: Pick<InternetArchiveCatalogRow, "content_type" | "content_metadata">,
  record: InternetArchiveRecord,
  section: "documentary" | "short",
): boolean {
  if (row.content_type === section) return true;
  return section === "short"
    && parseInternetArchiveRuntimeSeconds(record.runtime) === null
    && row.content_metadata.runtime_review_required === true;
}

/**
 * A short-film re-import may reclassify only an unpublished documentary row
 * that is still explicitly waiting for runtime review. Never replace a
 * published or rights-cleared catalogue record with a fresh pending import row.
 */
export function shouldReclassifyPendingInternetArchiveRuntime(
  existing: {
    published?: unknown;
    content_type?: unknown;
    content_metadata?: unknown;
  },
  incomingProviderId: string,
): boolean {
  if (existing.published !== false || existing.content_type !== "documentary") return false;
  const metadata = isRecord(existing.content_metadata) ? existing.content_metadata : {};
  return metadata.catalog_provider === "internet_archive"
    && metadata.provider_id === incomingProviderId
    && metadata.runtime_review_required === true
    && metadata.rights_review_status === "manual_review_required"
    && metadata.commercial_reuse_permitted === false;
}

const COMMERCIAL_LICENSES: Array<{ pattern: RegExp; label: string }> = [
  { pattern: /^\/publicdomain\/zero\/1\.0\/?$/i, label: "CC0 1.0 (dedicación al dominio público declarada)" },
  { pattern: /^\/publicdomain\/mark\/1\.0\/?$/i, label: "Public Domain Mark 1.0 (marcado por el uploader)" },
  { pattern: /^\/licenses\/publicdomain\/?$/i, label: "Declaración de dominio público de Internet Archive (requiere revisión)" },
  { pattern: /^\/licenses\/by\/(?:4\.0|3\.0|2\.5|2\.0|1\.0)\/?$/i, label: "Creative Commons Atribución (CC BY)" },
  { pattern: /^\/licenses\/by-sa\/(?:4\.0|3\.0|2\.5|2\.0|1\.0)\/?$/i, label: "Creative Commons Atribución-CompartirIgual (CC BY-SA)" },
];

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function firstText(value: unknown): string {
  const candidate = Array.isArray(value) ? value[0] : value;
  return typeof candidate === "string" || typeof candidate === "number"
    ? String(candidate).replace(/<[^>]*>/g, " ").replace(/&nbsp;/gi, " ").replace(/&amp;/gi, "&").replace(/\s+/g, " ").trim()
    : "";
}

export function parseInternetArchiveSearchPage(payload: unknown): InternetArchiveSearchPage {
  if (!isRecord(payload)) {
    throw new Error("Internet Archive devolvió una respuesta de búsqueda no JSON.");
  }
  const providerError = firstText(payload.error)
    || firstText(payload.message)
    || (isRecord(payload.user_message)
      ? firstText(payload.user_message.text) || firstText(payload.user_message.msg_type)
      : firstText(payload.user_message));
  if (providerError) {
    throw new Error("Internet Archive rechazó la consulta: " + providerError.slice(0, 180));
  }
  if (!isRecord(payload.response) || !Array.isArray(payload.response.docs)) {
    const keys = Object.keys(payload).slice(0, 8).join(", ");
    throw new Error("Internet Archive devolvió una respuesta sin response.docs (claves: " + (keys || "ninguna") + ").");
  }
  const totalValue = Number(payload.response.numFound);
  if (!Number.isSafeInteger(totalValue) || totalValue < 0) {
    throw new Error("Internet Archive devolvió un total de resultados no válido.");
  }
  return {
    docs: payload.response.docs.filter(isRecord) as InternetArchiveRecord[],
    total: totalValue,
  };
}

export function getInternetArchiveCommercialLicense(value: unknown): { url: string; label: string } | null {
  const raw = firstText(value);
  if (!raw) return null;
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return null;
    if (parsed.hostname.toLowerCase() !== "creativecommons.org") return null;
    if (parsed.search || parsed.hash || parsed.username || parsed.password) return null;
    const match = COMMERCIAL_LICENSES.find((license) => license.pattern.test(parsed.pathname));
    if (!match) return null;
    return {
      url: "https://creativecommons.org" + parsed.pathname.replace(/\/$/, "") + "/",
      label: match.label,
    };
  } catch {
    return null;
  }
}

export function parseInternetArchiveRuntimeSeconds(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value) && value > 0) {
    const seconds = Math.round(value);
    return Number.isSafeInteger(seconds) && seconds <= INTERNET_ARCHIVE_MAX_RUNTIME_SECONDS
      ? seconds
      : null;
  }
  const raw = firstText(value);
  if (!raw) return null;
  if (/^\d+(?:\.\d+)?$/.test(raw)) {
    const seconds = Math.round(Number(raw));
    return Number.isSafeInteger(seconds)
      && seconds > 0
      && seconds <= INTERNET_ARCHIVE_MAX_RUNTIME_SECONDS
      ? seconds
      : null;
  }
  const parts = raw.split(":");
  if (parts.length === 2 && parts.every((part) => /^\d+$/.test(part))) {
    const [minutes, seconds] = parts.map(Number);
    if (seconds >= 60) return null;
    const totalSeconds = minutes * 60 + seconds;
    return totalSeconds <= INTERNET_ARCHIVE_MAX_RUNTIME_SECONDS ? totalSeconds : null;
  }
  if (parts.length === 3 && parts.every((part) => /^\d+$/.test(part))) {
    const [hours, minutes, seconds] = parts.map(Number);
    if (minutes >= 60 || seconds >= 60) return null;
    const totalSeconds = hours * 3600 + minutes * 60 + seconds;
    return totalSeconds <= INTERNET_ARCHIVE_MAX_RUNTIME_SECONDS ? totalSeconds : null;
  }

  // Some Archive item metadata stores human-readable runtimes such as
  // "27 min 13 sec" or "1 hr 2 min" rather than HH:MM:SS.
  const unitPattern = /(\d+(?:\.\d+)?)\s*(hours?|hrs?|hr|h|minutes?|mins?|min|m|seconds?|secs?|sec|s)\b/gi;
  let totalSeconds = 0;
  let matchedUnits = 0;
  for (const match of raw.toLowerCase().matchAll(unitPattern)) {
    const amount = Number(match[1]);
    const unit = match[2].toLowerCase();
    if (!Number.isFinite(amount) || amount < 0) return null;
    if (/^(?:h|hr|hrs|hour|hours)$/.test(unit)) totalSeconds += amount * 3600;
    else if (/^(?:m|min|mins|minute|minutes)$/.test(unit)) totalSeconds += amount * 60;
    else totalSeconds += amount;
    matchedUnits += 1;
  }
  const roundedTotalSeconds = Math.round(totalSeconds);
  if (
    matchedUnits > 0
    && Number.isSafeInteger(roundedTotalSeconds)
    && roundedTotalSeconds > 0
    && roundedTotalSeconds <= INTERNET_ARCHIVE_MAX_RUNTIME_SECONDS
  ) {
    return roundedTotalSeconds;
  }
  return null;
}

export function parseInternetArchiveItemRuntimeSeconds(payload: unknown): number | null {
  if (!isRecord(payload)) return null;
  const metadata = isRecord(payload.metadata) ? payload.metadata : null;
  // Internet Archive commonly exposes runtime in metadata.runtime, but some
  // audiovisual items use length or duration instead. Treat those documented
  // duration fields as equivalent before inspecting individual media files.
  const metadataRuntime = parseInternetArchiveRuntimeSeconds(metadata?.runtime)
    ?? parseInternetArchiveRuntimeSeconds(metadata?.length)
    ?? parseInternetArchiveRuntimeSeconds(metadata?.duration);
  if (metadataRuntime !== null) return metadataRuntime;

  const files = Array.isArray(payload.files) ? payload.files.filter(isRecord) : [];
  const videoLengths = files.flatMap((file) => {
    const name = firstText(file.name).toLowerCase();
    const format = firstText(file.format).toLowerCase();
    const isVideo = /\.(?:mp4|m4v|mkv|webm|ogv|avi|mpg|mpeg|mov|flv|f4v|m2ts|mts|ts)$/.test(name)
      || /(?:mpeg|h\.264|h264|webm|matroska|quicktime|video)/.test(format);
    if (!isVideo) return [];
    const seconds = parseInternetArchiveRuntimeSeconds(file.length);
    return seconds === null ? [] : [seconds];
  });
  return videoLengths.length ? Math.max(...videoLengths) : null;
}

/**
 * Import catalogue metadata independently from rights clearance.
 * Missing, non-commercial, or unknown licence declarations must not erase a
 * useful catalogue record; they instead keep it explicitly pending review.
 * Every imported row remains non-playable and not approved for commercial use.
 */
export function buildInternetArchiveCatalogRow(record: InternetArchiveRecord): InternetArchiveCatalogRow | null {
  const identifier = firstText(record.identifier);
  const title = firstText(record.title);
  const rawLicenseUrl = firstText(record.licenseurl);
  const recognizedLicense = getInternetArchiveCommercialLicense(rawLicenseUrl);
  const runtimeSeconds = parseInternetArchiveRuntimeSeconds(record.runtime);
  if (!/^[a-z0-9][a-z0-9._-]{1,99}$/i.test(identifier) || !title) {
    return null;
  }

  const creator = firstText(record.creator) || null;
  const description = firstText(record.description);
  const releaseText = firstText(record.date) || firstText(record.year);
  const yearMatch = releaseText.match(/(?:^|\D)((?:18|19|20)\d{2})(?:\D|$)/);
  const year = yearMatch ? Number(yearMatch[1]) : null;
  // Unknown runtime is kept in documentaries pending editorial classification.
  const contentType = runtimeSeconds !== null && runtimeSeconds < 30 * 60 ? "short" : "documentary";
  const runtimeMinutes = runtimeSeconds === null ? null : Math.max(1, Math.round(runtimeSeconds / 60));
  const officialPage = "https://archive.org/details/" + encodeURIComponent(identifier);
  const duration = runtimeMinutes === null ? null : runtimeMinutes + " min";
  const credit = creator ? "Internet Archive / Prelinger · " + creator : "Internet Archive / Prelinger · titular no indicado en los metadatos";
  const licenseLabel = recognizedLicense?.label
    || (rawLicenseUrl ? "Licencia declarada · pendiente de revisión" : "Licencia no indicada · pendiente de revisión");

  return {
    title,
    synopsis: description || "Ficha de archivo audiovisual. Descripción y derechos pendientes de revisión editorial.",
    genre: contentType === "short" ? "Cortometraje de archivo" : "Documental de archivo",
    release_year: year,
    duration,
    runtime_minutes: runtimeMinutes,
    art: "archive",
    creator,
    license: licenseLabel,
    credit,
    catalog_source: officialPage,
    reader_url: officialPage,
    video_url: null,
    audio_url: null,
    poster_url: null,
    content_type: contentType,
    content_metadata: {
      catalog_provider: "internet_archive",
      provider_collection: INTERNET_ARCHIVE_COLLECTION,
      provider_id: identifier,
      declared_license_url: rawLicenseUrl || null,
      declared_license_label: recognizedLicense?.label || null,
      rights_review_status: "manual_review_required",
      rights_review_note: "Ficha guardada solo para revisión interna. No publicar ni conectar archivos hasta verificar la licencia de la copia exacta, los derechos de música, imágenes, voces y restauraciones, y el permiso comercial para reutilizar la descripción en Colombia.",
      commercial_reuse_permitted: false,
      direct_playback_enabled: false,
      catalog_availability: "rights_pending_internal",
      playback_mode: "official_external_page_only_pending_rights_review",
      runtime_seconds: runtimeSeconds,
      runtime_review_required: runtimeSeconds === null,
    },
    // Rights and metadata reuse must be cleared before public catalogue display.
    published: false,
    status: "soon",
    requires_premium: false,
    audio_tracks: [],
    subtitle_tracks: [],
    audio_languages: [],
    has_latin_spanish: false,
  };
}
