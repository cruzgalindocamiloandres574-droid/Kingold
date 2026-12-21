import { NextResponse } from "next/server";
import { getLastCueEndSeconds } from "@/lib/subtitle-duration";

export const runtime = "nodejs";
export const revalidate = 86400;
export const maxDuration = 20;

const SPRING_ES419_SRT =
  "https://commons.wikimedia.org/wiki/TimedText:Spring_-_Blender_Open_Movie.webm.es-419.srt?action=raw";
const SOURCE_PAGE =
  "https://commons.wikimedia.org/wiki/TimedText:Spring_-_Blender_Open_Movie.webm.es-419.srt";
const SOURCE_HISTORY =
  "https://commons.wikimedia.org/w/index.php?action=history&title=TimedText:Spring_-_Blender_Open_Movie.webm.es-419.srt";
const FILM_SOURCE =
  "https://commons.wikimedia.org/wiki/File:Spring_-_Blender_Open_Movie.webm";
const FILM_LICENSE = "https://creativecommons.org/licenses/by/4.0/";
const SUBTITLE_LICENSE = "https://creativecommons.org/licenses/by-sa/4.0/";
const EXPECTED_LAST_CUE_SECONDS = 464;

function srtToVtt(source: string) {
  const normalized = source.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n").trim();
  if (!normalized) throw new Error("The Spring Latin American Latin American Latin American Spanish caption file is empty.");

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

  if (converted.length < 27) {
    throw new Error("The Spring Latin American Latin American Latin American Spanish caption file contains fewer than 27 reviewed Latin American Spanish cues.");
  }

  const attribution = [
    "NOTE",
    "Latin American Spanish (es-419) descriptive captions for Spring: Wikimedia Commons TimedText contributors.",
    "Source: " + SOURCE_PAGE,
    "Revision history: " + SOURCE_HISTORY,
    "Caption text license: CC BY-SA 4.0; adaptations preserve attribution and share-alike terms.",
    "Original film: Spring, Blender Foundation; CC BY 4.0. Attribution: © Blender Foundation | cloud.blender.org/spring.",
    "Modification: SRT converted to WebVTT by NOIR VAULT; the reviewed es-419 source wording and timings preserved.",
    "Language note: the official project page describes Spring as having no dialogue; this Spanish track captions relevant sounds and vocalizations, not dubbed speech.",
  ].join("\n");

  return "WEBVTT\n\n" + attribution + "\n\n" + converted.join("\n\n") + "\n";
}

export async function GET() {
  try {
    const response = await fetch(SPRING_ES419_SRT, {
      headers: {
        Accept: "text/plain",
        "User-Agent": "NOIR-VAULT subtitle adapter; Commons attribution and CC BY-SA terms preserved",
      },
      next: { revalidate: 86400 },
      signal: AbortSignal.timeout(15000),
    });

    if (!response.ok) {
      return new NextResponse("The Spring Latin American Latin American Latin American Spanish caption source is temporarily unavailable.", {
        status: 502,
        headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" },
      });
    }

    const source = await response.text();
    if (source.length > 150_000) {
      return new NextResponse("The subtitle source exceeds the supported size.", {
        status: 413,
        headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" },
      });
    }

    const vtt = srtToVtt(source);
    const lastCueSeconds = getLastCueEndSeconds(vtt);
    if (lastCueSeconds < EXPECTED_LAST_CUE_SECONDS - 0.5
      || lastCueSeconds > EXPECTED_LAST_CUE_SECONDS + 0.5) {
      return new NextResponse("The Spring Latin American Latin American Spanish caption source no longer matches the reviewed final cue.", {
        status: 422,
        headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" },
      });
    }

    return new NextResponse(vtt, {
      headers: {
        "content-type": "text/vtt; charset=utf-8",
        "content-disposition": 'inline; filename="spring-es-419.vtt"',
        "cache-control": "public, max-age=3600, s-maxage=86400",
        "x-content-type-options": "nosniff",
        "x-subtitle-language": "es",
        "x-subtitle-completeness": "dialogue-complete-no-dialogue",
        "x-subtitle-last-cue-seconds": String(lastCueSeconds),
        Link: '<' + SOURCE_PAGE + '>; rel="source", <' + SOURCE_HISTORY + '>; rel="history", <' + FILM_SOURCE + '>; rel="describedby", <' + FILM_LICENSE + '>; rel="license", <' + SUBTITLE_LICENSE + '>; rel="license"',
      },
    });
  } catch (error) {
    console.error("Spring Latin American Spanish subtitle adapter failed:", error);
    return new NextResponse("Could not load the reviewed Latin American Latin American Spanish captions for Spring.", {
      status: 502,
      headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" },
    });
  }
}
