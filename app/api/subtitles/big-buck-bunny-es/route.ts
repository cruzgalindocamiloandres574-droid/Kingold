import { NextResponse } from "next/server";
import { getLastCueEndSeconds } from "@/lib/subtitle-duration";

export const runtime = "nodejs";
export const revalidate = 86400;
export const maxDuration = 20;

const BIG_BUCK_BUNNY_ES_SRT =
  "https://commons.wikimedia.org/wiki/TimedText:Big_Buck_Bunny_4K.webm.es.srt?action=raw";
const SOURCE_PAGE =
  "https://commons.wikimedia.org/wiki/TimedText:Big_Buck_Bunny_4K.webm.es.srt";
const SOURCE_HISTORY =
  "https://commons.wikimedia.org/w/index.php?action=history&title=TimedText:Big_Buck_Bunny_4K.webm.es.srt";
const FILM_SOURCE =
  "https://commons.wikimedia.org/wiki/File:Big_Buck_Bunny_4K.webm";
const FILM_LICENSE = "https://creativecommons.org/licenses/by/3.0/";
const SUBTITLE_LICENSE = "https://creativecommons.org/licenses/by-sa/4.0/";
const EXPECTED_LAST_CUE_SECONDS = 625.707;

function srtToVtt(source: string) {
  const normalized = source.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n").trim();
  if (!normalized) throw new Error("The Big Buck Bunny Spanish caption file is empty.");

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

  if (converted.length < 30 || converted.length > 40) {
    throw new Error("The Big Buck Bunny Spanish descriptive-caption file no longer matches the reviewed 32-cue source.");
  }

  const attribution = [
    "NOTE",
    "Spanish descriptive captions: Wikimedia Commons TimedText contributors.",
    "Source: " + SOURCE_PAGE,
    "Revision history: " + SOURCE_HISTORY,
    "Caption text license: CC BY-SA 4.0; adaptations preserve attribution and share-alike terms.",
    "Original film: Big Buck Bunny (2008), Blender Foundation; CC BY 3.0.",
    "Attribution: (c) copyright 2008, Blender Foundation / www.bigbuckbunny.org",
    "Modification: SRT converted to WebVTT by NOIR VAULT; original wording and timings preserved.",
    "Language note: the film has no spoken dialogue. This Spanish track describes the audible effects and vocalizations and translates the on-screen project title; it is not a Spanish dub.",
    "Completeness review: final descriptive cue ends at 10:25.707 on the 10:35 4K source. The remaining closing credits contain no dialogue.",
  ].join("\n");

  return "WEBVTT\n\n" + attribution + "\n\n" + converted.join("\n\n") + "\n";
}

export async function GET() {
  try {
    const response = await fetch(BIG_BUCK_BUNNY_ES_SRT, {
      headers: {
        Accept: "text/plain",
        "User-Agent": "NOIR-VAULT subtitle adapter; Commons attribution and CC BY-SA terms preserved",
      },
      next: { revalidate: 86400 },
      signal: AbortSignal.timeout(15000),
    });

    if (!response.ok) {
      return new NextResponse("The Big Buck Bunny Spanish caption source is temporarily unavailable.", {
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
      return new NextResponse("The Big Buck Bunny Spanish captions no longer match the reviewed final cue.", {
        status: 422,
        headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" },
      });
    }

    return new NextResponse(vtt, {
      headers: {
        "content-type": "text/vtt; charset=utf-8",
        "content-disposition": 'inline; filename="big-buck-bunny-es.vtt"',
        "cache-control": "public, max-age=3600, s-maxage=86400",
        "x-content-type-options": "nosniff",
        "x-subtitle-language": "es",
        "x-subtitle-completeness": "descriptive-no-dialogue",
        "x-subtitle-last-cue-seconds": String(lastCueSeconds),
        Link: '<' + SOURCE_PAGE + '>; rel="source", <' + SOURCE_HISTORY + '>; rel="history", <' + FILM_SOURCE + '>; rel="describedby", <' + FILM_LICENSE + '>; rel="license", <' + SUBTITLE_LICENSE + '>; rel="license"',
      },
    });
  } catch (error) {
    console.error("Big Buck Bunny Spanish subtitle adapter failed:", error);
    return new NextResponse("Could not load the reviewed Spanish descriptive captions for Big Buck Bunny.", {
      status: 502,
      headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" },
    });
  }
}
