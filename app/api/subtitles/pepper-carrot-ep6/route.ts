import { NextResponse } from "next/server";
import { getLastCueEndSeconds } from "@/lib/subtitle-duration";

export const runtime = "nodejs";
export const revalidate = 86400;
export const maxDuration = 20;

const PEPPER_CARROT_EP6_SPANISH_SRT =
  "https://commons.wikimedia.org/wiki/TimedText:Morevna_Project_-_Pepper%26Carrot_(animated_comic)_-_Episode_6_-_The_Potion_Contest.webm.es.srt?action=raw";

function srtToVtt(source: string) {
  const normalized = source.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n").trim();
  if (!normalized) throw new Error("The official subtitle file is empty.");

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

  if (!converted.length) throw new Error("The official subtitle file has no valid cues.");
  const attribution = [
    "NOTE",
    "Spanish subtitle contributor: The Harvett Vault (Wikimedia Commons), CC BY-SA 4.0.",
    "Source: https://commons.wikimedia.org/wiki/TimedText:Morevna_Project_-_Pepper%26Carrot_(animated_comic)_-_Episode_6_-_The_Potion_Contest.webm.es.srt",
    "Revision history: https://commons.wikimedia.org/w/index.php?action=history&title=TimedText:Morevna_Project_-_Pepper%26Carrot_(animated_comic)_-_Episode_6_-_The_Potion_Contest.webm.es.srt",
    "License: https://creativecommons.org/licenses/by-sa/4.0/",
    "Modification: SRT converted to WebVTT by NOIR VAULT; subtitle wording not edited.",
  ].join("\n");
  return "WEBVTT\n\n" + attribution + "\n\n" + converted.join("\n\n") + "\n";
}

export async function GET() {
  try {
    const response = await fetch(PEPPER_CARROT_EP6_SPANISH_SRT, {
      headers: { "User-Agent": "NOIR-VAULT/7.0 subtitle format adapter; Wikimedia Commons attribution preserved" },
      next: { revalidate: 86400 },
      signal: AbortSignal.timeout(15000),
    });
    if (!response.ok) {
      return new NextResponse("Wikimedia Commons subtitles are temporarily unavailable.", {
        status: 502,
        headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" },
      });
    }

    const source = await response.text();
    if (source.length > 1_000_000) {
      return new NextResponse("Subtitle source exceeds the supported size.", {
        status: 413,
        headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" },
      });
    }

    const vtt = srtToVtt(source);
    const lastCueSeconds = getLastCueEndSeconds(vtt);
    if (lastCueSeconds < 7 * 60) {
      return new NextResponse("The Spanish subtitle source is incomplete; last valid cue ends at " + lastCueSeconds + " seconds.", {
        status: 422,
        headers: {
          "content-type": "text/plain; charset=utf-8",
          "cache-control": "no-store",
          "x-subtitle-last-cue-seconds": String(lastCueSeconds),
          "x-subtitle-source-length": String(source.length),
          "x-subtitle-cue-count": String((vtt.match(/--> /g) || []).length),
          "x-subtitle-has-final-spanish-text": String(vtt.includes("no es realmente una poción")),
        },
      });
    }

    return new NextResponse(vtt, {
      headers: {
        "content-type": "text/vtt; charset=utf-8",
        "content-disposition": 'inline; filename="pepper-carrot-episode-6-es.vtt"',
        "cache-control": "public, max-age=3600, s-maxage=86400",
        "x-content-type-options": "nosniff",
        "x-subtitle-completeness": lastCueSeconds >= 7 * 60 + 20 ? "complete" : "partial",
        "x-subtitle-last-cue-seconds": String(lastCueSeconds),
        Link: '<https://commons.wikimedia.org/wiki/TimedText:Morevna_Project_-_Pepper%26Carrot_(animated_comic)_-_Episode_6_-_The_Potion_Contest.webm.es.srt>; rel="source", <https://creativecommons.org/licenses/by-sa/4.0/>; rel="license", <https://commons.wikimedia.org/w/index.php?action=history&title=TimedText:Morevna_Project_-_Pepper%26Carrot_(animated_comic)_-_Episode_6_-_The_Potion_Contest.webm.es.srt>; rel="history"',
      },
    });
  } catch (error) {
    console.error("Pepper & Carrot Episode 6 subtitle adapter failed:", error);
    return new NextResponse("Could not load the Spanish subtitles for Pepper & Carrot Episode 6.", {
      status: 502,
      headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" },
    });
  }
}
