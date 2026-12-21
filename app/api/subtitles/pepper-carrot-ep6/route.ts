import { NextResponse } from "next/server";
import { getLastCueEndSeconds } from "@/lib/subtitle-duration";

export const runtime = "nodejs";
export const revalidate = 86400;
export const maxDuration = 20;

const PEPPER_CARROT_EP6_SPANISH_SRT =
  "https://commons.wikimedia.org/wiki/TimedText:Morevna_Project_-_Pepper%26Carrot_(animated_comic)_-_Episode_6_-_The_Potion_Contest.webm.es.srt?action=raw";
const PEPPER_CARROT_EP6_ENGLISH_SRT =
  "https://raw.githubusercontent.com/morevnaproject-org/subtitles-translation/master/output/pepper-and-carrot-ep6/pepper-and-carrot-ep6-eng.srt";

function getTimingPairs(source: string): string[] {
  return [...source.matchAll(
    /(\d{2}:\d{2}:\d{2})[,.](\d{3})\s+-->\s+(\d{2}:\d{2}:\d{2})[,.](\d{3})/g
  )].map((match) => match[1] + "." + match[2] + "|" + match[3] + "." + match[4]);
}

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

  if (!converted.length) throw new Error("The Spanish subtitle file has no valid cues.");
  const attribution = [
    "NOTE",
    "Spanish subtitle contributor: The Harvett Vault (Wikimedia Commons), CC BY-SA 4.0.",
    "Source: https://commons.wikimedia.org/wiki/TimedText:Morevna_Project_-_Pepper%26Carrot_(animated_comic)_-_Episode_6_-_The_Potion_Contest.webm.es.srt",
    "Revision history: https://commons.wikimedia.org/w/index.php?action=history&title=TimedText:Morevna_Project_-_Pepper%26Carrot_(animated_comic)_-_Episode_6_-_The_Potion_Contest.webm.es.srt",
    "License: https://creativecommons.org/licenses/by-sa/4.0/",
    "Modification: SRT converted to WebVTT by NOIR VAULT; subtitle wording not edited.",
    "Coverage review: all 98 Spanish cue timings match all 98 English source caption timings in order.",
  ].join("\n");
  return "WEBVTT\n\n" + attribution + "\n\n" + converted.join("\n\n") + "\n";
}

export async function GET() {
  try {
    const headers = {
      "User-Agent": "NOIR-VAULT/7.0 subtitle format adapter; source attribution preserved",
    };
    const [spanishResponse, englishResponse] = await Promise.all([
      fetch(PEPPER_CARROT_EP6_SPANISH_SRT, {
        headers,
        next: { revalidate: 86400 },
        signal: AbortSignal.timeout(15000),
      }),
      fetch(PEPPER_CARROT_EP6_ENGLISH_SRT, {
        headers,
        next: { revalidate: 86400 },
        signal: AbortSignal.timeout(15000),
      }),
    ]);

    if (!spanishResponse.ok || !englishResponse.ok) {
      return new NextResponse("A source subtitle file is temporarily unavailable.", {
        status: 502,
        headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" },
      });
    }

    const [spanishSource, englishSource] = await Promise.all([
      spanishResponse.text(),
      englishResponse.text(),
    ]);
    if (spanishSource.length > 1_000_000 || englishSource.length > 1_000_000) {
      return new NextResponse("A subtitle source exceeds the supported size.", {
        status: 413,
        headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" },
      });
    }

    const spanishPairs = getTimingPairs(spanishSource);
    const englishPairs = getTimingPairs(englishSource);
    const timingsMatch = spanishPairs.length === 98
      && englishPairs.length === 98
      && spanishPairs.every((pair, index) => pair === englishPairs[index]);

    if (!timingsMatch) {
      return new NextResponse("The Spanish subtitle timing does not match the complete English source captions.", {
        status: 422,
        headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" },
      });
    }

    const vtt = srtToVtt(spanishSource);
    const lastCueSeconds = getLastCueEndSeconds(vtt);
    if (lastCueSeconds < 6 * 60 + 30) {
      return new NextResponse("The Spanish subtitle source ends before the final dialogue captions.", {
        status: 422,
        headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" },
      });
    }

    return new NextResponse(vtt, {
      headers: {
        "content-type": "text/vtt; charset=utf-8",
        "content-disposition": 'inline; filename="pepper-carrot-episode-6-es.vtt"',
        "cache-control": "public, max-age=3600, s-maxage=86400",
        "x-content-type-options": "nosniff",
        "x-subtitle-completeness": "complete",
        "x-subtitle-cue-count": String(spanishPairs.length),
        "x-subtitle-last-cue-seconds": String(lastCueSeconds),
        "x-subtitle-timing-verified": "true",
        Link: '<https://commons.wikimedia.org/wiki/TimedText:Morevna_Project_-_Pepper%26Carrot_(animated_comic)_-_Episode_6_-_The_Potion_Contest.webm.es.srt>; rel="source", <https://creativecommons.org/licenses/by-sa/4.0/>; rel="license", <https://commons.wikimedia.org/w/index.php?action=history&title=TimedText:Morevna_Project_-_Pepper%26Carrot_(animated_comic)_-_Episode_6_-_The_Potion_Contest.webm.es.srt>; rel="history", <' + PEPPER_CARROT_EP6_ENGLISH_SRT + '>; rel="timing-reference"',
      },
    });
  } catch (error) {
    console.error("Pepper & Carrot Episode 6 subtitle adapter failed:", error);
    return new NextResponse("Could not load the verified Spanish subtitles for Pepper & Carrot Episode 6.", {
      status: 502,
      headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" },
    });
  }
}
