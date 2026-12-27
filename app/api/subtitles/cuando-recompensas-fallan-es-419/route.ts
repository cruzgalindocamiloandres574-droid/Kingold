import { NextResponse } from "next/server";
import { getLastCueEndSeconds } from "@/lib/subtitle-duration";
import { applyReviewedSpanishSubtitleCorrections } from "@/lib/subtitle-text-corrections";

export const runtime = "nodejs";
export const revalidate = 86400;
export const maxDuration = 20;

const TIMEDTEXT_API =
  "https://commons.wikimedia.org/w/api.php?action=timedtext&title=File%3ACuando_las_recompensas_fallan.webm&lang=es-419&trackformat=vtt";
const SOURCE_PAGE =
  "https://commons.wikimedia.org/wiki/File:Cuando_las_recompensas_fallan.webm";
const SOURCE_TIMEDTEXT_PAGE =
  "https://commons.wikimedia.org/wiki/TimedText:Cuando_las_recompensas_fallan.webm.es-419.srt";
const SOURCE_HISTORY =
  "https://commons.wikimedia.org/w/index.php?action=history&title=TimedText:Cuando_las_recompensas_fallan.webm.es-419.srt";
const FILM_LICENSE = "https://creativecommons.org/licenses/by/3.0/";
const SUBTITLE_LICENSE = "https://creativecommons.org/licenses/by-sa/4.0/";
const EXPECTED_LAST_CUE_SECONDS = 284.6;
const EXPECTED_FILM_DURATION_SECONDS = 285.434;
const MINIMUM_CUE_COUNT = 91;

function addAttribution(source: string) {
  const normalized = source.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n").trim();
  if (!normalized.startsWith("WEBVTT")) {
    throw new Error("The Cobra Effect explainer Latin American Spanish subtitle source is not valid WebVTT.");
  }

  const blocks = normalized.split(/\n\s*\n+/);
  const cueBlocks = blocks.filter((block) => /\s-->\s/.test(block));
  if (cueBlocks.length !== 92) {
    throw new Error("The Cobra Effect Spanish subtitle source has changed from the reviewed 92-cue version.");
  }

  const finalCue = cueBlocks[cueBlocks.length - 1];
  const finalText = finalCue.split("\n").slice(2).join(" ").trim();
  const finalTiming = finalCue.match(/(\d{2}:\d{2}:\d{2}\.\d{3})\s+-->\s+(\d{2}:\d{2}:\d{2}\.\d{3})/);
  if (!/Subtitulado por:\s*Janelle C\./i.test(finalText) || !finalTiming) {
    throw new Error("The trailing subtitle credit differs from the reviewed credit cue.");
  }

  const toSeconds = (stamp: string) => {
    const [hours, minutes, seconds] = stamp.split(":");
    return Number(hours) * 3600 + Number(minutes) * 60 + Number(seconds);
  };
  const lastCueEnd = toSeconds(finalTiming[2]);
  if (lastCueEnd <= EXPECTED_FILM_DURATION_SECONDS) {
    throw new Error("The original subtitle credit no longer extends past the film runtime; manual review is required.");
  }

  // The final TimedText block is a subtitler credit rather than dialogue and
  // extends past the source video's final frame. Preserve that credit below
  // instead of serving a cue that the player cannot display in full.
  const retainedBlocks = blocks.filter((block) => block !== finalCue);
  const retainedVtt = applyReviewedSpanishSubtitleCorrections(retainedBlocks.join("\n\n"));
  const cueCount = (retainedVtt.match(/\s-->\s/g) || []).length;
  if (cueCount < MINIMUM_CUE_COUNT) {
    throw new Error("The playable Spanish subtitle source contains too few dialogue cues.");
  }

  const attribution = [
    "NOTE",
    "Latin American Spanish subtitles (es-419): Wikimedia Commons TimedText contributors.",
    "Subtitle source: " + SOURCE_TIMEDTEXT_PAGE,
    "Subtitle revision history: " + SOURCE_HISTORY,
    "Subtitle text license: CC BY-SA 4.0; retain attribution and share-alike terms for adaptations.",
    "Original film: Cuando las recompensas fallan (2019), Magic Markers; CC BY 3.0.",
    "Film source: " + SOURCE_PAGE,
    "Subtitle contributor credit in the source's out-of-range final cue: Janelle C.",
    "Modification: the out-of-range subtitler-credit cue was moved into this NOTE; 24 reviewed orthographic, grammatical and transcription corrections were applied without changing the 91 cue timings.",
    "Editorial adaptation: NOIR VAULT; original contributor credit is retained and the adapted subtitle text remains under CC BY-SA 4.0.",
    "Completeness review: 91 Spanish Latin American dialogue cues; final dialogue cue ends at 00:04:44.600 against a 00:04:45.434 film runtime.",
  ].join("\n");

  return "WEBVTT\n\n" + attribution + "\n\n" + retainedVtt.slice("WEBVTT".length).trim() + "\n";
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
      return new NextResponse("The Cobra Effect explainer Latin American Spanish subtitle source is temporarily unavailable.", {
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

    const vtt = addAttribution(source);
    const lastCueSeconds = getLastCueEndSeconds(vtt);
    if (Math.abs(lastCueSeconds - EXPECTED_LAST_CUE_SECONDS) > 0.5) {
      return new NextResponse("The Spanish dialogue subtitles no longer match the reviewed final dialogue cue.", {
        status: 422,
        headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" },
      });
    }

    return new NextResponse(vtt, {
      headers: {
        "content-type": "text/vtt; charset=utf-8",
        "content-disposition": 'inline; filename="cuando-recompensas-fallan-es-419.vtt"',
        "cache-control": "public, max-age=3600, s-maxage=86400",
        "x-content-type-options": "nosniff",
        "x-subtitle-language": "es-419",
        "x-subtitle-completeness": "complete-dialogue",
        "x-subtitle-editorial-review": "reviewed-orthography-and-transcription",
        "x-subtitle-last-cue-seconds": String(lastCueSeconds),
        Link: '<' + SOURCE_TIMEDTEXT_PAGE + '>; rel="source", <' + SOURCE_HISTORY + '>; rel="history", <' + SOURCE_PAGE + '>; rel="describedby", <' + FILM_LICENSE + '>; rel="license", <' + SUBTITLE_LICENSE + '>; rel="license"',
      },
    });
  } catch (error) {
    console.error("Cuando las recompensas fallan Spanish subtitle adapter failed:", error);
    return new NextResponse("Could not load the reviewed complete Latin American Spanish subtitles for Cuando las recompensas fallan.", {
      status: 502,
      headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" },
    });
  }
}
