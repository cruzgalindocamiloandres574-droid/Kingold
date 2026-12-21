import { NextResponse } from "next/server";
import { getLastCueEndSeconds } from "@/lib/subtitle-duration";

export const runtime = "nodejs";
export const revalidate = 86400;
export const maxDuration = 20;

const SPRITE_FRIGHT_ES_SRT =
  "https://commons.wikimedia.org/wiki/TimedText:Sprite_Fright_-_Blender_Open_Movie-full_movie.webm.es.srt?action=raw";
const SOURCE_PAGE =
  "https://commons.wikimedia.org/wiki/TimedText:Sprite_Fright_-_Blender_Open_Movie-full_movie.webm.es.srt";
const SOURCE_HISTORY =
  "https://commons.wikimedia.org/w/index.php?action=history&title=TimedText:Sprite_Fright_-_Blender_Open_Movie-full_movie.webm.es.srt";
const FILM_SOURCE =
  "https://commons.wikimedia.org/wiki/File:Sprite_Fright_-_Blender_Open_Movie-full_movie.webm";
const FILM_LICENSE = "https://creativecommons.org/licenses/by/1.0/";
const SUBTITLE_LICENSE = "https://creativecommons.org/licenses/by-sa/4.0/";
const EXPECTED_LAST_CUE_SECONDS = 535.417;
const REQUIRED_RESTORED_CUES = [
  {
    start: "00:07:06.359",
    end: "00:07:08.140",
    text: "¡Maldita sea, baya sprite!",
  },
  {
    start: "00:07:08.141",
    end: "00:07:09.608",
    text: "¡Quema! ¡Quema!",
  },
];

function srtToVtt(source: string) {
  const normalized = source.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n").trim();
  if (!normalized) throw new Error("The Sprite Fright Spanish subtitle file is empty.");

  const cues = normalized.split(/\n\s*\n+/);
  const converted: string[] = [];
  const seenStarts = new Set<string>();

  for (const cue of cues) {
    const lines = cue.split("\n").map((line) => line.trimEnd());
    const timingIndex = lines.findIndex((line) =>
      /^\d{2,}:\d{2}:\d{2}[,.]\d{3}\s+-->\s+\d{2,}:\d{2}:\d{2}[,.]\d{3}/.test(line.trim())
    );
    if (timingIndex < 0) continue;

    const timing = lines[timingIndex]
      .trim()
      .replace(/(\d{2,}:\d{2}:\d{2}),(\d{3})/g, "$1.$2");
    const start = timing.split(/\s+-->\s+/)[0];
    const text = lines.slice(timingIndex + 1).join("\n").trim();
    if (!text) continue;
    seenStarts.add(start);
    converted.push(timing + "\n" + text);
  }

  if (converted.length < 75) {
    throw new Error("The Sprite Fright Spanish subtitle file contains too few valid cues.");
  }

  for (const cue of REQUIRED_RESTORED_CUES) {
    if (seenStarts.has(cue.start)) {
      throw new Error("A manually restored Sprite Fright caption already exists in the source; review the adapter before changing it.");
    }
    converted.push(cue.start + " --> " + cue.end + "\n" + cue.text);
  }

  const parseStart = (cue: string) => cue.slice(0, 12);
  converted.sort((a, b) => parseStart(a).localeCompare(parseStart(b)));

  const attribution = [
    "NOTE",
    "Spanish subtitles: Wikimedia Commons TimedText contributors.",
    "Source: " + SOURCE_PAGE,
    "Revision history: " + SOURCE_HISTORY,
    "Subtitle text license: CC BY-SA 4.0; adaptations preserve attribution and share-alike terms.",
    "Original film: Sprite Fright, Blender Foundation / Blender Studio; CC BY 1.0.",
    "Attribution: (CC) Blender Foundation | studio.blender.org",
    "Modification: SRT converted to WebVTT by NOIR VAULT. Two missing dialogue cues at 07:06.359 and 07:08.141 were translated into Spanish by NOIR VAULT from the English closed-caption track to complete the dialogue; all original Spanish cue wording and timings are preserved.",
  ].join("\n");

  return "WEBVTT\n\n" + attribution + "\n\n" + converted.join("\n\n") + "\n";
}

export async function GET() {
  try {
    const response = await fetch(SPRITE_FRIGHT_ES_SRT, {
      headers: {
        Accept: "text/plain",
        "User-Agent": "NOIR-VAULT subtitle adapter; Commons attribution and CC BY-SA terms preserved",
      },
      next: { revalidate: 86400 },
      signal: AbortSignal.timeout(15000),
    });

    if (!response.ok) {
      return new NextResponse("The Sprite Fright Spanish subtitle source is temporarily unavailable.", {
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
      return new NextResponse("The Spanish captions no longer match the reviewed final dialogue cue.", {
        status: 422,
        headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" },
      });
    }

    return new NextResponse(vtt, {
      headers: {
        "content-type": "text/vtt; charset=utf-8",
        "content-disposition": 'inline; filename="sprite-fright-es.vtt"',
        "cache-control": "public, max-age=3600, s-maxage=86400",
        "x-content-type-options": "nosniff",
        "x-subtitle-language": "es",
        "x-subtitle-completeness": "complete-dialogue-restored",
        "x-subtitle-last-cue-seconds": String(lastCueSeconds),
        "x-subtitle-restored-cues": "2",
        Link: '<' + SOURCE_PAGE + '>; rel="source", <' + SOURCE_HISTORY + '>; rel="history", <' + FILM_SOURCE + '>; rel="describedby", <' + FILM_LICENSE + '>; rel="license", <' + SUBTITLE_LICENSE + '>; rel="license"',
      },
    });
  } catch (error) {
    console.error("Sprite Fright Spanish subtitle adapter failed:", error);
    return new NextResponse("Could not load the reviewed complete Spanish subtitles for Sprite Fright.", {
      status: 502,
      headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" },
    });
  }
}
