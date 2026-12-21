import { NextResponse } from "next/server";
import { getLastCueEndSeconds } from "@/lib/subtitle-duration";

export const runtime = "nodejs";
export const revalidate = 86400;
export const maxDuration = 20;

const ELEPHANTS_DREAM_ES_419_SRT =
  "https://commons.wikimedia.org/wiki/TimedText:Elephants_Dream_(2006).webm.es-419.srt?action=raw";
const SOURCE_PAGE =
  "https://commons.wikimedia.org/wiki/TimedText:Elephants_Dream_(2006).webm.es-419.srt";
const SOURCE_HISTORY =
  "https://commons.wikimedia.org/w/index.php?action=history&title=TimedText:Elephants_Dream_(2006).webm.es-419.srt";
const FILM_SOURCE =
  "https://commons.wikimedia.org/wiki/File:Elephant%27s_Dream.ogv";
const FILM_LICENSE = "https://creativecommons.org/licenses/by/2.5/";
const SUBTITLE_LICENSE = "https://creativecommons.org/licenses/by-sa/4.0/";
const EXPECTED_LAST_CUE_SECONDS = 540;

function srtToVtt(source: string) {
  const normalized = source.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n").trim();
  if (!normalized) throw new Error("The Elephants Dream Latin American Spanish subtitle file is empty.");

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

  if (converted.length < 75) {
    throw new Error("The Elephants Dream Spanish subtitle file contains too few valid cues.");
  }

  const attribution = [
    "NOTE",
    "Latin American Spanish subtitles (es-419): Wikimedia Commons TimedText contributors.",
    "Source: " + SOURCE_PAGE,
    "Revision history: " + SOURCE_HISTORY,
    "Subtitle text license: CC BY-SA 4.0; adaptations must preserve attribution and share-alike terms.",
    "Original film: Elephants Dream (2006), Blender Foundation / Netherlands Media Art Institute; CC BY 2.5.",
    "Attribution: (c) copyright 2006, Blender Foundation / Netherlands Media Art Institute / www.elephantsdream.org",
    "Modification: SRT converted to WebVTT by NOIR VAULT; subtitle wording and timings preserved.",
    "Completeness review: Spanish final dialogue cue at 09:00.000; the English subtitle track for this same media file ends at 08:59.860. The remaining film section has no dialogue cues in that reference track.",
  ].join("\n");

  return "WEBVTT\n\n" + attribution + "\n\n" + converted.join("\n\n") + "\n";
}

export async function GET() {
  try {
    const response = await fetch(ELEPHANTS_DREAM_ES_419_SRT, {
      headers: {
        Accept: "text/plain",
        "User-Agent": "NOIR-VAULT subtitle adapter; Commons attribution and CC BY-SA terms preserved",
      },
      next: { revalidate: 86400 },
      signal: AbortSignal.timeout(15000),
    });

    if (!response.ok) {
      return new NextResponse("The Elephants Dream Spanish subtitle source is temporarily unavailable.", {
        status: 502,
        headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" },
      });
    }

    const source = await response.text();
    if (source.length > 250_000) {
      return new NextResponse("The subtitle source exceeds the supported size.", {
        status: 413,
        headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" },
      });
    }

    const vtt = srtToVtt(source);
    const lastCueSeconds = getLastCueEndSeconds(vtt);
    if (lastCueSeconds < EXPECTED_LAST_CUE_SECONDS - 0.5
      || lastCueSeconds > EXPECTED_LAST_CUE_SECONDS + 0.5) {
      return new NextResponse("The Spanish subtitles no longer match the reviewed final dialogue cue.", {
        status: 422,
        headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" },
      });
    }

    return new NextResponse(vtt, {
      headers: {
        "content-type": "text/vtt; charset=utf-8",
        "content-disposition": 'inline; filename="elephants-dream-es-419.vtt"',
        "cache-control": "public, max-age=3600, s-maxage=86400",
        "x-content-type-options": "nosniff",
        "x-subtitle-language": "es-419",
        "x-subtitle-completeness": "complete-dialogue",
        "x-subtitle-last-cue-seconds": String(lastCueSeconds),
        Link: '<' + SOURCE_PAGE + '>; rel="source", <' + SOURCE_HISTORY + '>; rel="history", <' + FILM_SOURCE + '>; rel="describedby", <' + FILM_LICENSE + '>; rel="license", <' + SUBTITLE_LICENSE + '>; rel="license"',
      },
    });
  } catch (error) {
    console.error("Elephants Dream Latin American Spanish subtitle adapter failed:", error);
    return new NextResponse("Could not load the reviewed complete Latin American Spanish subtitles for Elephants Dream.", {
      status: 502,
      headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" },
    });
  }
}
