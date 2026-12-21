import { NextResponse } from "next/server";
import { getLastCueEndSeconds } from "@/lib/subtitle-duration";

export const runtime = "nodejs";
export const revalidate = 86400;
export const maxDuration = 20;

const SPANISH_SRT =
  "https://commons.wikimedia.org/wiki/TimedText:Cosmos_Laundromat_-_First_Cycle_-_Official_Blender_Foundation_release.webm.es.srt?action=raw";
const ENGLISH_SRT =
  "https://commons.wikimedia.org/wiki/TimedText:Cosmos_Laundromat_-_First_Cycle_-_Official_Blender_Foundation_release.webm.en.srt?action=raw";
const SPANISH_SOURCE =
  "https://commons.wikimedia.org/wiki/TimedText:Cosmos_Laundromat_-_First_Cycle_-_Official_Blender_Foundation_release.webm.es.srt";
const ENGLISH_SOURCE =
  "https://commons.wikimedia.org/wiki/TimedText:Cosmos_Laundromat_-_First_Cycle_-_Official_Blender_Foundation_release.webm.en.srt";
const SPANISH_HISTORY =
  "https://commons.wikimedia.org/w/index.php?action=history&title=TimedText:Cosmos_Laundromat_-_First_Cycle_-_Official_Blender_Foundation_release.webm.es.srt";
const ENGLISH_HISTORY =
  "https://commons.wikimedia.org/w/index.php?action=history&title=TimedText:Cosmos_Laundromat_-_First_Cycle_-_Official_Blender_Foundation_release.webm.en.srt";
const FILM_SOURCE =
  "https://commons.wikimedia.org/wiki/File:Cosmos_Laundromat_-_First_Cycle_-_Official_Blender_Foundation_release.webm";
const OFFICIAL_FILM_LICENSE = "https://creativecommons.org/licenses/by/3.0/";
const COMMONS_REFERENCE_LICENSE = "https://creativecommons.org/licenses/by-sa/3.0/";
const CAPTION_LICENSE = "https://creativecommons.org/licenses/by-sa/4.0/";
const EXPECTED_LAST_CUE_SECONDS = 606.420;

type Cue = { start: string; end: string; text: string };

function parseSrt(source: string): Cue[] {
  const normalized = source.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n").trim();
  if (!normalized) return [];

  const cues: Cue[] = [];
  for (const block of normalized.split(/\n\s*\n+/)) {
    const lines = block.split("\n").map((line) => line.trimEnd());
    const timingIndex = lines.findIndex((line) =>
      /^\d{2,}:\d{2}:\d{2}[,.]\d{3}\s+-->\s+\d{2,}:\d{2}:\d{2}[,.]\d{3}/.test(line.trim())
    );
    if (timingIndex < 0) continue;

    const timing = lines[timingIndex].trim().replace(/,/g, ".");
    const [start, end] = timing.split(/\s+-->\s+/);
    const text = lines.slice(timingIndex + 1).join("\n").trim();
    if (!start || !end || !text) continue;
    cues.push({ start, end, text });
  }
  return cues;
}

function toSeconds(timestamp: string): number {
  const match = /^(\d{2,}):(\d{2}):(\d{2})\.(\d{3})$/.exec(timestamp);
  if (!match) throw new Error("Invalid subtitle timestamp.");
  return Number(match[1]) * 3600 + Number(match[2]) * 60 + Number(match[3]) + Number(match[4]) / 1000;
}

// The base Spanish track covers the spoken exchange. These additions translate
// missing opening captions, selected overlapping sound cues, and the post-dialogue
// sound design / two final vocal exclamations from the English captions of this
// exact Commons media file. All source timings are preserved.
const EXTRA_TRANSLATIONS: Array<{ start: string; end: string; text: string }> = [
  { start: "00:00:28.042", end: "00:00:29.792", text: "¡Guau!" },
  { start: "00:00:30.755", end: "00:00:34.168", text: "-[Atragantándose]\n-[La cuerda cruje y se balancea]" },
  { start: "00:00:37.271", end: "00:00:40.270", text: "[Forcejea y se ahoga]" },
  { start: "00:00:42.512", end: "00:00:45.800", text: "Ay, no, no, no, [llorando] no..." },
  { start: "00:00:46.568", end: "00:00:50.664", text: "[Alargando la voz] ¡No!" },
  { start: "00:00:50.750", end: "00:00:51.750", text: "[El «no» se desvanece]" },
  { start: "00:01:03.328", end: "00:01:04.664", text: "[Forcejea y jadea]" },
  { start: "00:01:05.296", end: "00:01:07.120", text: "[Jadeos]" },
  { start: "00:01:11.848", end: "00:01:12.938", text: "[Gemidos]" },
  { start: "00:01:15.648", end: "00:01:17.167", text: "[Resuellos]" },
  { start: "00:01:18.144", end: "00:01:20.042", text: "[Resuellos]" },
  { start: "00:01:24.940", end: "00:01:26.313", text: "[Forcejea suavemente]" },
  { start: "00:01:26.480", end: "00:01:27.542", text: "[Gruñe con fuerza]" },
  { start: "00:01:27.630", end: "00:01:29.250", text: "[Exhala y jadea]" },
  { start: "00:01:29.333", end: "00:01:31.125", text: "[Gruñidos]" },
  { start: "00:01:31.740", end: "00:01:34.083", text: "[Gruñe y resuella]" },
  { start: "00:01:35.885", end: "00:01:38.917", text: "[Resuellos de dolor]" },
  { start: "00:01:53.889", end: "00:01:56.956", text: "[Jadeos]" },
  { start: "00:02:00.542", end: "00:02:04.000", text: "[Jadeos]" },
  { start: "00:02:04.080", end: "00:02:05.889", text: "[Gemidos y resuellos]" },
  { start: "00:04:14.208", end: "00:04:17.917", text: "-[Gaviotas graznando]\n-[Olas del mar rompiendo suavemente]" },
  { start: "00:04:22.333", end: "00:04:24.008", text: "[Suspira]" },
  { start: "00:05:10.667", end: "00:05:11.708", text: "[Suena el temporizador]" },
  { start: "00:05:59.290", end: "00:06:00.917", text: "[No se escucha audio en los auriculares]" },
  { start: "00:06:09.750", end: "00:06:12.042", text: "[Se reproduce un sonido agudo y distorsionado]" },
  { start: "00:06:12.125", end: "00:06:15.000", text: "-[Gaviotas graznando]\n-[Olas del mar rompiendo suavemente]" },
  { start: "00:06:28.000", end: "00:06:29.458", text: "[Cambia de pista]" },
  { start: "00:06:29.542", end: "00:06:30.792", text: "[Avance rápido]" },
  { start: "00:06:33.792", end: "00:06:35.208", text: "[Música esperanzadora]" },
  { start: "00:06:42.600", end: "00:06:44.004", text: "[Retumbo lejano de un trueno]" },
  { start: "00:06:47.003", end: "00:06:47.917", text: "[Trueno retumbando]" },
  { start: "00:06:53.667", end: "00:06:55.167", text: "[Cronómetro haciendo tic-tac]" },
  { start: "00:06:55.250", end: "00:06:56.750", text: "[El dispositivo hace tic-tac al mismo ritmo]" },
  { start: "00:07:17.210", end: "00:07:18.238", text: "[Retumbo tenue]" },
  { start: "00:07:45.670", end: "00:07:46.950", text: "[La música continúa]" },
  { start: "00:08:06.070", end: "00:08:09.729", text: "[La música llega al clímax]\n[Vocalizaciones]" },
  { start: "00:08:21.063", end: "00:08:23.170", text: "[Continúan las vocalizaciones]" },
  { start: "00:08:33.813", end: "00:08:34.985", text: "[La música se suaviza]" },
  { start: "00:08:39.729", end: "00:08:41.000", text: "[La música se detiene]" },
  { start: "00:08:45.680", end: "00:08:46.545", text: "[Jadeos]" },
  { start: "00:08:47.080", end: "00:08:49.155", text: "[Jadeos]" },
  { start: "00:08:56.020", end: "00:08:58.188", text: "¿Eh...? ¿Eh?" },
  { start: "00:08:58.292", end: "00:08:59.830", text: "¿¡Eh!?" },
  { start: "00:08:59.920", end: "00:09:02.240", text: "[Fricción y chirridos]" },
  { start: "00:09:08.188", end: "00:09:11.750", text: "[Sonidos tranquilos de la naturaleza]" },
  { start: "00:09:15.400", end: "00:09:18.925", text: "[Motor en marcha]" },
  { start: "00:09:19.780", end: "00:09:21.930", text: "[El sonido del motor de la lavadora se desvanece]" },
  { start: "00:09:52.165", end: "00:09:54.020", text: "[La puerta de la lavadora se cierra]" },
  { start: "00:09:58.540", end: "00:09:59.706", text: "[Suena el temporizador]" },
  { start: "00:10:03.833", end: "00:10:06.420", text: "[Música esperanzadora y suave]" },
];

async function fetchCaptionSource(url: string) {
  const response = await fetch(url, {
    headers: {
      Accept: "text/plain",
      "User-Agent": "NOIR-VAULT subtitle adapter; Commons attribution and share-alike terms preserved",
    },
    next: { revalidate: 86400 },
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) throw new Error("A reviewed Commons subtitle source is temporarily unavailable.");
  const body = await response.text();
  if (body.length > 150_000) throw new Error("A subtitle source exceeds the supported size.");
  return body;
}

function buildVtt(spanishCues: Cue[], englishCues: Cue[]) {
  if (spanishCues.length < 58 || spanishCues.length > 65) {
    throw new Error("The Spanish base track no longer matches the reviewed 60-cue source.");
  }
  if (englishCues.length < 108 || englishCues.length > 112) {
    throw new Error("The English reference track no longer matches the reviewed 109-cue source.");
  }

  const spanishLast = Math.max(...spanishCues.map((cue) => toSeconds(cue.end)));
  if (spanishLast < 350 || spanishLast > 355) {
    throw new Error("The Spanish base track no longer ends at the reviewed end of dialogue.");
  }

  const englishLast = Math.max(...englishCues.map((cue) => toSeconds(cue.end)));
  if (englishLast < EXPECTED_LAST_CUE_SECONDS - 0.5
    || englishLast > EXPECTED_LAST_CUE_SECONDS + 0.5) {
    throw new Error("The English reference captions no longer match the reviewed final cue.");
  }

  const englishByStart = new Map(englishCues.map((cue) => [cue.start, cue]));
  const combined = [...spanishCues];

  for (const addition of EXTRA_TRANSLATIONS) {
    const original = englishByStart.get(addition.start);
    if (!original || original.end !== addition.end) {
      throw new Error("An English reference cue changed; the Spanish adaptation must be reviewed before publication.");
    }
    combined.push({ start: addition.start, end: addition.end, text: addition.text });
  }

  combined.sort((a, b) =>
    toSeconds(a.start) - toSeconds(b.start) || toSeconds(a.end) - toSeconds(b.end)
  );

  const starts = new Set<string>();
  for (const cue of combined) {
    if (starts.has(cue.start)) throw new Error("Duplicate subtitle cue start time.");
    starts.add(cue.start);
  }

  const note = [
    "NOTE",
    "Base Spanish dialogue captions: Wikimedia Commons TimedText contributors.",
    "Spanish source: " + SPANISH_SOURCE,
    "Spanish source revision history: " + SPANISH_HISTORY,
    "English reference for missing captions: " + ENGLISH_SOURCE,
    "English source revision history: " + ENGLISH_HISTORY,
    "Caption text and translated adaptations: CC BY-SA 4.0; this adaptation preserves attribution and share-alike terms.",
    "Official Gooseberry project film: Cosmos Laundromat: First Cycle (2015), Blender Foundation; CC BY 3.0.",
    "The Commons reference master used to match subtitle timings is separately published under CC BY-SA 3.0.",
    "Attribution: (CC) Blender Foundation | gooseberry.blender.org",
    "Modification: SRT converted to WebVTT by NOIR VAULT. Fifty missing opening, sound-effect and ending cues were translated into Spanish from the English captions for the same film; all source timings are preserved.",
    "Language note: this is Spanish subtitle text, not Latin American Spanish audio or a dub.",
  ].join("\n");

  return "WEBVTT\n\n" + note + "\n\n" + combined
    .map((cue) => cue.start + " --> " + cue.end + "\n" + cue.text)
    .join("\n\n") + "\n";
}

export async function GET() {
  try {
    const [spanishSource, englishSource] = await Promise.all([
      fetchCaptionSource(SPANISH_SRT),
      fetchCaptionSource(ENGLISH_SRT),
    ]);

    const spanishCues = parseSrt(spanishSource);
    const englishCues = parseSrt(englishSource);
    const vtt = buildVtt(spanishCues, englishCues);
    const lastCueSeconds = getLastCueEndSeconds(vtt);

    if (lastCueSeconds < EXPECTED_LAST_CUE_SECONDS - 0.5
      || lastCueSeconds > EXPECTED_LAST_CUE_SECONDS + 0.5) {
      return new NextResponse("The adapted Spanish captions no longer match the reviewed final cue.", {
        status: 422,
        headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" },
      });
    }

    return new NextResponse(vtt, {
      headers: {
        "content-type": "text/vtt; charset=utf-8",
        "content-disposition": 'inline; filename="cosmos-laundromat-es.vtt"',
        "cache-control": "public, max-age=3600, s-maxage=86400",
        "x-content-type-options": "nosniff",
        "x-subtitle-language": "es",
        "x-subtitle-completeness": "complete-dialogue-and-descriptive",
        "x-subtitle-last-cue-seconds": String(lastCueSeconds),
        "x-subtitle-base-cues": String(parseSrt(spanishSource).length),
        "x-subtitle-translated-cues": String(EXTRA_TRANSLATIONS.length),
        Link: '<' + SPANISH_SOURCE + '>; rel="source", <' + ENGLISH_SOURCE + '>; rel="source", <' + SPANISH_HISTORY + '>; rel="history", <' + ENGLISH_HISTORY + '>; rel="history", <' + FILM_SOURCE + '>; rel="describedby", <' + OFFICIAL_FILM_LICENSE + '>; rel="license", <' + COMMONS_REFERENCE_LICENSE + '>; rel="license", <' + CAPTION_LICENSE + '>; rel="license"',
      },
    });
  } catch (error) {
    console.error("Cosmos Laundromat Spanish subtitle adapter failed:", error);
    return new NextResponse("Could not load and validate the reviewed Spanish captions for Cosmos Laundromat.", {
      status: 502,
      headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" },
    });
  }
}
