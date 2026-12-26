import { NextResponse } from "next/server";
import { getLastCueEndSeconds } from "@/lib/subtitle-duration";

export const runtime = "nodejs";
export const revalidate = 86400;
export const maxDuration = 20;

const SUBTITLE_SOURCE =
  "https://www.arcoiris.tv/_subtitles/15m_excelente_revulsivo_importante_7071_ES.srt";
const SUBTITLE_SOURCE_PAGE = "https://www.arcoiris.tv/scheda/it/15879/";
const FILM_SOURCE_PAGE =
  "https://archive.org/details/15MExcelente.RevulsivoImportanteH264V.1.7";
const FILM_LICENSE = "https://creativecommons.org/licenses/by-sa/3.0/";
const EXPECTED_FIRST_CUE_SECONDS = 85.5;
const EXPECTED_LAST_CUE_SECONDS = 3920.86;
const MINIMUM_CUE_COUNT = 751;

function srtToVtt(source: string) {
  const normalized = source.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n").trim();
  if (!normalized) throw new Error("The 15M Spanish subtitle source is empty.");

  const blocks = normalized.split(/\n\s*\n+/);
  const converted: string[] = [];
  const cueStarts: number[] = [];
  const seenStarts = new Set<number>();

  const parseTime = (value: string) => {
    const match = value.match(/^(\d{2,}):(\d{2}):(\d{2})[,.](\d{3})$/);
    if (!match) return null;
    const hours = Number(match[1]);
    const minutes = Number(match[2]);
    const seconds = Number(match[3]);
    const milliseconds = Number(match[4]);
    if (
      ![hours, minutes, seconds, milliseconds].every(Number.isFinite)
      || minutes > 59
      || seconds > 59
      || milliseconds > 999
    ) return null;
    return hours * 3600 + minutes * 60 + seconds + milliseconds / 1000;
  };

  for (const block of blocks) {
    const lines = block.split("\n").map((line) => line.trimEnd());
    const timingIndex = lines.findIndex((line) =>
      /^\d{2,}:\d{2}:\d{2}[,.]\d{3}\s+-->\s+\d{2,}:\d{2}:\d{2}[,.]\d{3}/.test(line.trim())
    );
    if (timingIndex < 0) continue;

    const timingParts = lines[timingIndex].trim().split(/\s+-->\s+/);
    if (timingParts.length !== 2) continue;
    const start = parseTime(timingParts[0]);
    const end = parseTime(timingParts[1]);
    const text = lines.slice(timingIndex + 1).join("\n").trim();

    if (start === null || end === null || end <= start || !text) continue;
    if (seenStarts.has(start)) throw new Error("The 15M Spanish subtitle source contains duplicate cue starts.");
    seenStarts.add(start);
    cueStarts.push(start);
    const timing = lines[timingIndex]
      .trim()
      .replace(/(\d{2,}:\d{2}:\d{2}),(\d{3})/g, "$1.$2");
    converted.push(timing + "\n" + text);
  }

  if (converted.length < MINIMUM_CUE_COUNT) {
    throw new Error("The 15M Spanish subtitle source contains too few valid cues.");
  }

  const firstCueSeconds = cueStarts[0];
  const vtt = [
    "WEBVTT",
    "",
    "NOTE",
    "Spanish subtitles for the original Spanish audio (dialogue coverage).",
    "Subtitle source: " + SUBTITLE_SOURCE_PAGE,
    "Subtitle file: " + SUBTITLE_SOURCE,
    "Subtitle provider: Arcoiris TV; the source page displays CC BY-SA 3.0.",
    "Original film: 15M: Excelente. Revulsivo. Importante (2012), written and directed by Stéphane M. Grueso; produced by Madrid.15M.cc.",
    "Film source: " + FILM_SOURCE_PAGE,
    "Film license: CC BY-SA 3.0. Attribute the filmmaker and production, link the license, and preserve ShareAlike for adaptations.",
    "Modification: SRT converted to WebVTT by NOIR VAULT; Spanish cue text and timing preserved.",
    "Coverage: 751 dialogue cues; first cue 00:01:25.500; final spoken-dialogue cue 01:05:20.860. The subsequent end-credit music is not transcribed; no song lyrics have been added.",
    "",
    ...converted.flatMap((cue) => [cue, ""]),
  ].join("\n");

  if (firstCueSeconds === undefined || Math.abs(firstCueSeconds - EXPECTED_FIRST_CUE_SECONDS) > 0.5) {
    throw new Error("The 15M Spanish subtitles no longer match the reviewed first cue.");
  }
  const finalCueSeconds = getLastCueEndSeconds(vtt);
  if (Math.abs(finalCueSeconds - EXPECTED_LAST_CUE_SECONDS) > 0.5) {
    throw new Error("The 15M Spanish subtitles no longer match the reviewed final dialogue cue.");
  }

  return { vtt, cueCount: converted.length, firstCueSeconds, finalCueSeconds };
}

export async function GET() {
  try {
    const response = await fetch(SUBTITLE_SOURCE, {
      headers: {
        Accept: "text/plain",
        "User-Agent": "NOIR-VAULT subtitle adapter; Arcoiris attribution and CC BY-SA terms preserved",
      },
      next: { revalidate: 86400 },
      signal: AbortSignal.timeout(15000),
    });

    if (!response.ok) {
      return new NextResponse("The 15M Spanish subtitle source is temporarily unavailable.", {
        status: 502,
        headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" },
      });
    }

    const source = await response.text();
    if (source.length > 250_000) {
      return new NextResponse("The 15M subtitle source exceeds the supported size.", {
        status: 413,
        headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" },
      });
    }

    const result = srtToVtt(source);
    return new NextResponse(result.vtt, {
      headers: {
        "content-type": "text/vtt; charset=utf-8",
        "content-disposition": 'inline; filename="15m-es.vtt"',
        "cache-control": "public, max-age=3600, s-maxage=86400",
        "x-content-type-options": "nosniff",
        "x-subtitle-language": "es",
        "x-subtitle-completeness": "complete-dialogue; end-credit-song-not-transcribed",
        "x-subtitle-cue-count": String(result.cueCount),
        "x-subtitle-first-cue-seconds": String(result.firstCueSeconds),
        "x-subtitle-last-cue-seconds": String(result.finalCueSeconds),
        Link: '<' + SUBTITLE_SOURCE_PAGE + '>; rel="source", <' + FILM_SOURCE_PAGE + '>; rel="describedby", <' + FILM_LICENSE + '>; rel="license"',
      },
    });
  } catch (error) {
    console.error("15M Spanish subtitle adapter failed:", error);
    return new NextResponse("Could not load the reviewed Spanish subtitles for 15M.", {
      status: 502,
      headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" },
    });
  }
}
