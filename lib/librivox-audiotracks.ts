import { getSafeAudioUrl } from "./safe-media-url.ts";

export const LIBRIVOX_AUDIO_TRACK_BATCH_SIZE = 5;
export const LIBRIVOX_MAX_AUDIO_TRACKS_PER_BOOK = 120;

export type LibriVoxAudioTrack = {
  label: string;
  language: string;
  url: string;
};

export type LibriVoxAudioTrackPage = {
  tracks: LibriVoxAudioTrack[];
  fetchedCount: number;
  skippedInvalidCount: number;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function cleanText(value: unknown): string {
  if (typeof value !== "string" && typeof value !== "number") return "";
  return String(value)
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 240);
}

const LANGUAGE_CODES: Record<string, string> = {
  Arabic: "ar",
  Chinese: "zh",
  Czech: "cs",
  Danish: "da",
  Dutch: "nl",
  English: "en",
  Esperanto: "eo",
  Finnish: "fi",
  French: "fr",
  German: "de",
  Greek: "el",
  Hungarian: "hu",
  Italian: "it",
  Japanese: "ja",
  Latin: "la",
  Multilingual: "mul",
  Norwegian: "no",
  Polish: "pl",
  Portuguese: "pt",
  Russian: "ru",
  Spanish: "es",
  Swedish: "sv",
  Turkish: "tr",
};

function normalizeLanguage(value: unknown, fallbackLanguage: string): string {
  const raw = cleanText(value);
  const mapped = LANGUAGE_CODES[raw];
  if (mapped) return mapped;
  if (/^[a-z]{2,3}(?:-[a-z0-9]{2,8})*$/i.test(raw) && raw.length <= 35) return raw;
  return /^[a-z]{2,3}(?:-[a-z0-9]{2,8})*$/i.test(fallbackLanguage)
    ? fallbackLanguage
    : "und";
}

function isOfficialArchiveMp3(value: unknown): string | null {
  const safeUrl = getSafeAudioUrl(value);
  if (!safeUrl) return null;
  try {
    const parsed = new URL(safeUrl);
    const host = parsed.hostname.toLowerCase();
    const isArchiveHost = host === "archive.org" || host.endsWith(".archive.org");
    if (!isArchiveHost || !parsed.pathname.toLowerCase().endsWith(".mp3")) return null;
    return safeUrl;
  } catch {
    return null;
  }
}

/**
 * Parse the official LibriVox audiotracks response. The API returns each
 * section's listen_url; only direct HTTPS MP3 URLs hosted by Archive.org
 * are accepted. Section.language can default to English when a section has
 * no language row, so callers may prefer the parent project's official
 * reading language for every section. Language tags do not prove accent,
 * ownership, public-domain status in Colombia, or commercial rights.
 */
export function parseLibriVoxAudioTracks(
  payload: unknown,
  fallbackLanguage = "es",
  useBookLanguageForSections = false,
): LibriVoxAudioTrackPage {
  if (!isRecord(payload) || !Array.isArray(payload.sections)) {
    throw new Error("LibriVox audiotracks API devolvió una respuesta sin sections válida.");
  }

  const tracks: LibriVoxAudioTrack[] = [];
  const seenUrls = new Set<string>();
  let skippedInvalidCount = 0;

  for (let index = 0; index < payload.sections.length; index += 1) {
    if (tracks.length >= LIBRIVOX_MAX_AUDIO_TRACKS_PER_BOOK) {
      skippedInvalidCount += payload.sections.length - index;
      break;
    }
    const section = payload.sections[index];
    if (!isRecord(section)) {
      skippedInvalidCount += 1;
      continue;
    }

    const url = isOfficialArchiveMp3(section.listen_url);
    if (!url || seenUrls.has(url)) {
      skippedInvalidCount += 1;
      continue;
    }

    const sectionNumber = Number(section.section_number);
    const safeNumber = Number.isSafeInteger(sectionNumber) && sectionNumber > 0
      ? sectionNumber
      : index + 1;
    const title = cleanText(section.title) || cleanText(section.file_name) || "Capítulo " + safeNumber;
    const language = useBookLanguageForSections
      ? normalizeLanguage(fallbackLanguage, fallbackLanguage)
      : normalizeLanguage(section.language, fallbackLanguage);

    seenUrls.add(url);
    tracks.push({
      label: String(safeNumber).padStart(2, "0") + " · " + title,
      language,
      url,
    });
  }

  return {
    tracks,
    fetchedCount: payload.sections.length,
    skippedInvalidCount,
  };
}
