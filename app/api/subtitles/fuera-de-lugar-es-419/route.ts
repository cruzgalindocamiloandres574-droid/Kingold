import { NextResponse } from "next/server";
import { getLastCueEndSeconds } from "@/lib/subtitle-duration";
import { applyReviewedOffsideSpanishSubtitleCorrections } from "@/lib/subtitle-text-corrections";

export const runtime = "nodejs";
export const revalidate = 86400;
export const maxDuration = 20;

const TIMEDTEXT_API =
  "https://commons.wikimedia.org/w/api.php?action=timedtext&title=File%3AQu%C3%A9_es_el_fuera_de_lugar.webm&lang=es-419&trackformat=vtt";
const SOURCE_PAGE =
  "https://commons.wikimedia.org/wiki/File:Qu%C3%A9_es_el_fuera_de_lugar.webm";
const SOURCE_TIMEDTEXT_PAGE =
  "https://commons.wikimedia.org/wiki/TimedText:Qu%C3%A9_es_el_fuera_de_lugar.webm.es-419.srt";
const SOURCE_HISTORY =
  "https://commons.wikimedia.org/w/index.php?action=history&title=TimedText:Qu%C3%A9_es_el_fuera_de_lugar.webm.es-419.srt";
const FILM_LICENSE = "https://creativecommons.org/licenses/by/3.0/";
const SUBTITLE_LICENSE = "https://creativecommons.org/licenses/by-sa/4.0/";
const EXPECTED_LAST_CUE_SECONDS = 232.16;
const MINIMUM_CUE_COUNT = 111;

function addAttribution(source: string) {
  const normalized = source.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n").trim();
  if (!normalized.startsWith("WEBVTT")) {
    throw new Error("The offside explainer Latin American Spanish subtitle source is not valid WebVTT.");
  }

  const cueCount = (normalized.match(/\s-->\s/g) || []).length;
  if (cueCount < MINIMUM_CUE_COUNT) {
    throw new Error("The offside explainer Spanish subtitle source contains too few valid cues.");
  }

  const attribution = [
    "NOTE",
    "Latin American Spanish subtitles (es-419): Wikimedia Commons TimedText contributors.",
    "Subtitle source: " + SOURCE_TIMEDTEXT_PAGE,
    "Subtitle revision history: " + SOURCE_HISTORY,
    "Subtitle text license: CC BY-SA 4.0; retain attribution and share-alike terms for adaptations.",
    "Original film: Qué es el fuera de lugar (2015), Magic Markers; CC BY 3.0.",
    "Film source: " + SOURCE_PAGE,
    "Modification: 4 reviewed editorial corrections improve grammar and regional phrasing; the original 111 cue IDs and timings are preserved.",
    "Editorial adaptation: NOIR VAULT; original contributor attribution is retained and the adapted subtitle remains under CC BY-SA 4.0.",
    "Completeness review: 111 Spanish Latin American cues; final cue ends at 00:03:52.160 against a 00:03:52.297 film runtime.",
  ].join("\n");

  return "WEBVTT\n\n" + attribution + "\n\n" + normalized.slice("WEBVTT".length).trim() + "\n";
}

export async function GET() {
  try {
    const response = await fetch(TIMEDTEXT_API, {
      headers: {
        Accept: "text/vtt",
        "User-Agent": "NOIR-VAULT subtitle adapter; Commons attribution and CC BY-SA terms preserved",
      },
      next: { revalidate: 86400 },
      signal: AbortSignal.timeout(15000),
    });

    if (!response.ok) {
      return new NextResponse("The offside explainer Latin American Spanish subtitle source is temporarily unavailable.", {
        status: 502,
        headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" },
      });
    }

    const source = await response.text();
    if (source.length > 100_000) {
      return new NextResponse("The subtitle source exceeds the supported size.", {
        status: 413,
        headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" },
      });
    }

    const vtt = addAttribution(applyReviewedOffsideSpanishSubtitleCorrections(source));
    const lastCueSeconds = getLastCueEndSeconds(vtt);
    if (lastCueSeconds < EXPECTED_LAST_CUE_SECONDS - 0.5
      || lastCueSeconds > EXPECTED_LAST_CUE_SECONDS + 0.5) {
      return new NextResponse("The offside explainer Spanish subtitles no longer match the reviewed final cue.", {
        status: 422,
        headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" },
      });
    }

    return new NextResponse(vtt, {
      headers: {
        "content-type": "text/vtt; charset=utf-8",
        "content-disposition": 'inline; filename="fuera-de-lugar-es-419.vtt"',
        "cache-control": "public, max-age=3600, s-maxage=86400",
        "x-content-type-options": "nosniff",
        "x-subtitle-language": "es-419",
        "x-subtitle-completeness": "complete",
        "x-subtitle-editorial-review": "reviewed-orthography-and-transcription",
        "x-subtitle-last-cue-seconds": String(lastCueSeconds),
        "Link": '<' + SOURCE_TIMEDTEXT_PAGE + '>; rel="source", <' + SOURCE_HISTORY + '>; rel="history", <' + SOURCE_PAGE + '>; rel="describedby", <' + FILM_LICENSE + '>; rel="license", <' + SUBTITLE_LICENSE + '>; rel="license"',
      },
    });
  } catch (error) {
    console.error("Offside explainer Latin American Spanish subtitle adapter failed:", error);
    return new NextResponse("Could not load the reviewed complete Latin American Spanish subtitles for Qué es el fuera de lugar.", {
      status: 502,
      headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" },
    });
  }
}
