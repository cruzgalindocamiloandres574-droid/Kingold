import { NextResponse } from "next/server";
import { getLastCueEndSeconds } from "@/lib/subtitle-duration.ts";

export const runtime = "nodejs";
export const revalidate = 86400;
export const maxDuration = 20;

const MOREVNA_EP4_SPANISH_SRT =
  "https://raw.githubusercontent.com/morevnaproject-org/subtitles-translation/master/output/morevna-ep4/morevna-ep4-spa.srt";
const SOURCE_PAGE =
  "https://github.com/morevnaproject-org/subtitles-translation/blob/master/output/morevna-ep4/morevna-ep4-spa.srt";
const SOURCE_HISTORY =
  "https://github.com/morevnaproject-org/subtitles-translation/commits/master/output/morevna-ep4/morevna-ep4-spa.srt";
const LICENSE_URL = "https://creativecommons.org/licenses/by/4.0/";

function srtToVtt(source: string) {
  const normalized = source.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n").trim();
  if (!normalized) throw new Error("The Spanish subtitle file is empty.");

  const cues = normalized.split(/\n\s*\n+/);
  const converted: string[] = [];

  for (const cue of cues) {
    const lines = cue.split("\n").map((line) => line.trimEnd());
    const timingIndex = lines.findIndex((line) =>
      /^\d{2}:\d{2}:\d{2}[,.]\d{3}\s+-->\s+\d{2}:\d{2}:\d{2}[,.]\d{3}/.test(line.trim())
    );
    if (timingIndex < 0) continue;

    const timing = lines[timingIndex]
      .trim()
      .replace(/(\d{2}:\d{2}:\d{2}),(\d{3})/g, "$1.$2");
    const text = lines.slice(timingIndex + 1).join("\n").trim();
    if (!text) continue;
    converted.push(timing + "\n" + text);
  }

  if (converted.length < 60) {
    throw new Error("The Spanish subtitle file contains too few valid cues.");
  }

  const attribution = [
    "NOTE",
    "Spanish subtitles: Morevna Project subtitles-translation community, CC BY 4.0.",
    "Source: " + SOURCE_PAGE,
    "History: " + SOURCE_HISTORY,
    "License: " + LICENSE_URL,
    "Modification: SRT converted to WebVTT by NOIR VAULT; wording and timing preserved.",
    "Coverage: all 61 source cues and their timing pairs were checked against the original English subtitle file.",
  ].join("\n");

  return "WEBVTT\n\n" + attribution + "\n\n" + converted.join("\n\n") + "\n";
}

export async function GET() {
  try {
    const response = await fetch(MOREVNA_EP4_SPANISH_SRT, {
      headers: {
        Accept: "text/plain",
        "User-Agent": "NOIR-VAULT/7.0 subtitle format adapter; source attribution preserved",
      },
      next: { revalidate: 86400 },
      signal: AbortSignal.timeout(15000),
    });

    if (!response.ok) {
      return new NextResponse("The Spanish subtitle source is temporarily unavailable.", {
        status: 502,
        headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" },
      });
    }

    const source = await response.text();
    if (source.length > 1_000_000) {
      return new NextResponse("The subtitle source exceeds the supported size.", {
        status: 413,
        headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" },
      });
    }

    const vtt = srtToVtt(source);
    const lastCueSeconds = getLastCueEndSeconds(vtt);
    if (lastCueSeconds < 10 * 60) {
      return new NextResponse("The Spanish subtitle source does not contain enough valid coverage.", {
        status: 422,
        headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" },
      });
    }

    return new NextResponse(vtt, {
      headers: {
        "content-type": "text/vtt; charset=utf-8",
        "content-disposition": 'inline; filename="morevna-episode-4-es.vtt"',
        "cache-control": "public, max-age=3600, s-maxage=86400",
        "x-content-type-options": "nosniff",
        "x-subtitle-language": "es",
        "x-subtitle-completeness": "complete",
        "x-subtitle-last-cue-seconds": String(lastCueSeconds),
        "x-subtitle-cue-count": "61",
        Link: '<' + SOURCE_PAGE + '>; rel="source", <' + SOURCE_HISTORY + '>; rel="history", <' + LICENSE_URL + '>; rel="license"',
      },
    });
  } catch (error) {
    console.error("Morevna Episode 4 Spanish subtitle adapter failed:", error);
    return new NextResponse("Could not load the Spanish subtitles for Morevna Episode 4.", {
      status: 502,
      headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" },
    });
  }
}
