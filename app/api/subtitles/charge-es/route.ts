import { NextResponse } from "next/server";
import { getLastCueEndSeconds } from "@/lib/subtitle-duration";

export const runtime = "nodejs";
export const revalidate = 86400;
export const maxDuration = 20;

const CHARGE_ES_SRT =
  "https://commons.wikimedia.org/wiki/TimedText:Charge_-_Blender_Open_Movie-full_movie.webm.es.srt?action=raw";
const SOURCE_PAGE =
  "https://commons.wikimedia.org/wiki/TimedText:Charge_-_Blender_Open_Movie-full_movie.webm.es.srt";
const SOURCE_HISTORY =
  "https://commons.wikimedia.org/w/index.php?action=history&title=TimedText:Charge_-_Blender_Open_Movie-full_movie.webm.es.srt";
const FILM_SOURCE =
  "https://commons.wikimedia.org/wiki/File:Charge_-_Blender_Open_Movie-full_movie.webm";
const FILM_LICENSE = "https://creativecommons.org/licenses/by/4.0/";
const SUBTITLE_LICENSE = "https://creativecommons.org/licenses/by-sa/4.0/";
const EXPECTED_CUE_COUNT = 23;
const EXPECTED_LAST_CUE_SECONDS = 232.938;

function srtToVtt(source: string) {
  const normalized = source.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n").trim();
  if (!normalized) throw new Error("The Charge Spanish caption file is empty.");

  const cues = normalized.split(/\n\s*\n+/);
  const converted: string[] = [];

  for (const cue of cues) {
    const lines = cue.split("\n").map((line) => line.trimEnd());
    const timingIndex = lines.findIndex((line) =>
      /^\d{2,}:\d{2}:\d{2}[,.]\d{3}\s+-->\s+\d{2,}:\d{2}:\d{2}[,.]\d{3}/.test(line.trim())
    );
    if (timingIndex < 0) continue;

    const timing = lines[timingIndex]
      .trim()
      .replace(/(\d{2,}:\d{2}:\d{2}),(\d{3})/g, "$1.$2");
    const text = lines.slice(timingIndex + 1).join("\n").trim();
    if (!text) continue;
    converted.push(timing + "\n" + text);
  }

  if (converted.length !== EXPECTED_CUE_COUNT) {
    throw new Error("The Charge Spanish caption file no longer matches the reviewed 23-cue reference.");
  }

  const attribution = [
    "NOTE",
    "Spanish descriptive captions for Charge: Wikimedia Commons TimedText contributors.",
    "Source: " + SOURCE_PAGE,
    "Revision history: " + SOURCE_HISTORY,
    "Caption text license: CC BY-SA 4.0; adaptations preserve attribution and share-alike terms.",
    "Original film: Charge (2022), Blender Studio; CC BY 4.0.",
    "Attribution: (CC) Blender Foundation | studio.blender.org",
    "Modification: SRT converted to WebVTT by NOIR VAULT; source wording and timings preserved.",
    "Language note: Charge has no spoken language. This Spanish track describes sound effects and the on-screen title; it is not a Spanish dub or audio track.",
    "Coverage note: the Spanish and English Commons caption references for this same film file share the same 23 cue timings and end at 03:52.938. The remaining film segment has no cues in either reference.",
  ].join("\n");

  return "WEBVTT\n\n" + attribution + "\n\n" + converted.join("\n\n") + "\n";
}

export async function GET() {
  try {
    const response = await fetch(CHARGE_ES_SRT, {
      headers: {
        Accept: "text/plain",
        "User-Agent": "NOIR-VAULT subtitle adapter; Commons attribution and CC BY-SA terms preserved",
      },
      next: { revalidate: 86400 },
      signal: AbortSignal.timeout(15000),
    });

    if (!response.ok) {
      return new NextResponse("The Charge Spanish caption source is temporarily unavailable.", {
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

    const vtt = srtToVtt(source);
    const lastCueSeconds = getLastCueEndSeconds(vtt);
    if (lastCueSeconds < EXPECTED_LAST_CUE_SECONDS - 0.5
      || lastCueSeconds > EXPECTED_LAST_CUE_SECONDS + 0.5) {
      return new NextResponse("The Charge Spanish captions no longer match the reviewed final cue.", {
        status: 422,
        headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" },
      });
    }

    return new NextResponse(vtt, {
      headers: {
        "content-type": "text/vtt; charset=utf-8",
        "content-disposition": 'inline; filename="charge-es.vtt"',
        "cache-control": "public, max-age=3600, s-maxage=86400",
        "x-content-type-options": "nosniff",
        "x-subtitle-language": "es",
        "x-subtitle-completeness": "descriptive-no-dialogue",
        "x-subtitle-last-cue-seconds": String(lastCueSeconds),
        Link: '<' + SOURCE_PAGE + '>; rel="source", <' + SOURCE_HISTORY + '>; rel="history", <' + FILM_SOURCE + '>; rel="describedby", <' + FILM_LICENSE + '>; rel="license", <' + SUBTITLE_LICENSE + '>; rel="license"',
      },
    });
  } catch (error) {
    console.error("Charge Spanish subtitle adapter failed:", error);
    return new NextResponse("Could not load the reviewed Spanish descriptive captions for Charge.", {
      status: 502,
      headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" },
    });
  }
}
