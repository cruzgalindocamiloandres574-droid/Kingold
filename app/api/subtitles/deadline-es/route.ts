import { NextResponse } from "next/server";
import { getLastCueEndSeconds } from "@/lib/subtitle-duration";

export const runtime = "nodejs";
export const revalidate = 86400;
export const maxDuration = 20;

const DEADLINE_ES_VTT =
  "https://raw.githubusercontent.com/ableplayer/ableplayer/b4b17020ddccc8c631b5210927695883b4ea1bc4/media/deadline_captions_es.vtt";
const SOURCE_PAGE =
  "https://github.com/ableplayer/ableplayer/blob/b4b17020ddccc8c631b5210927695883b4ea1bc4/demos/deadline.html";
const CAPTION_SOURCE =
  "https://github.com/ableplayer/ableplayer/blob/b4b17020ddccc8c631b5210927695883b4ea1bc4/media/deadline_captions_es.vtt";
const CAPTION_LICENSE =
  "https://github.com/ableplayer/ableplayer/blob/b4b17020ddccc8c631b5210927695883b4ea1bc4/LICENSE";
const FILM_SOURCE = "https://morevnaproject.org/shorts/deadline/";
const FILM_LICENSE = "https://creativecommons.org/licenses/by/4.0/";
const EXPECTED_CUE_COUNT = 20;
const EXPECTED_LAST_CUE_SECONDS = 54.853;

function validateAndAnnotate(source: string) {
  const normalized = source.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n").trim();
  if (!normalized.startsWith("WEBVTT")) {
    throw new Error("The Deadline Spanish caption source is not valid WebVTT.");
  }

  const cueCount = (normalized.match(/^\d{2}:\d{2}:\d{2}\.\d{3}\s+-->\s+\d{2}:\d{2}:\d{2}\.\d{3}/gm) ?? []).length;
  if (cueCount !== EXPECTED_CUE_COUNT) {
    throw new Error("The Deadline Spanish caption source no longer matches the reviewed 20-cue file.");
  }

  const lastCueSeconds = getLastCueEndSeconds(normalized);
  if (lastCueSeconds < EXPECTED_LAST_CUE_SECONDS - 0.5
    || lastCueSeconds > EXPECTED_LAST_CUE_SECONDS + 0.5) {
    throw new Error("The Deadline Spanish captions no longer match the reviewed final cue.");
  }

  const attribution = [
    "NOTE",
    "Spanish captions sourced from Able Player Contributors; copyright notice and MIT license retained.",
    "Caption source and revision: " + CAPTION_SOURCE,
    "Original film: The Deadline (2018), Morevna Project / Morevna School; Creative Commons Attribution 4.0.",
    "Film credits: original comic by Ilya Goryuch; animation by Tamara Khudyakova; voice and sound by Stas Kholodilin.",
    "Modification: original WebVTT preserved and served by NOIR VAULT through a same-origin route.",
    "Language note: these are Spanish subtitles. The source film's public English version is not a Latin-American Spanish dub.",
  ].join("\n");

  return "WEBVTT\n\n" + attribution + "\n\n" + normalized.slice("WEBVTT".length).trim() + "\n";
}

export async function GET() {
  try {
    const response = await fetch(DEADLINE_ES_VTT, {
      headers: {
        Accept: "text/vtt,text/plain",
        "User-Agent": "NOIR-VAULT subtitle adapter; Able Player MIT attribution and Morevna CC BY 4.0 credits retained",
      },
      next: { revalidate: 86400 },
      signal: AbortSignal.timeout(15000),
    });

    if (!response.ok) {
      return new NextResponse("The Deadline Spanish caption source is temporarily unavailable.", {
        status: 502,
        headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" },
      });
    }

    const source = await response.text();
    if (source.length > 30_000) {
      return new NextResponse("The Deadline subtitle source exceeds the supported size.", {
        status: 413,
        headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" },
      });
    }

    const vtt = validateAndAnnotate(source);
    const lastCueSeconds = getLastCueEndSeconds(vtt);

    return new NextResponse(vtt, {
      headers: {
        "content-type": "text/vtt; charset=utf-8",
        "content-disposition": 'inline; filename="the-deadline-es.vtt"',
        "cache-control": "public, max-age=3600, s-maxage=86400",
        "x-content-type-options": "nosniff",
        "x-subtitle-language": "es",
        "x-subtitle-completeness": "complete-dialogue-and-audio-cues",
        "x-subtitle-cue-count": String(EXPECTED_CUE_COUNT),
        "x-subtitle-last-cue-seconds": String(lastCueSeconds),
        Link: '<' + CAPTION_SOURCE + '>; rel="source", <' + SOURCE_PAGE + '>; rel="describedby", <' + CAPTION_LICENSE + '>; rel="license", <' + FILM_SOURCE + '>; rel="describedby", <' + FILM_LICENSE + '>; rel="license"',
      },
    });
  } catch (error) {
    console.error("The Deadline Spanish subtitle adapter failed:", error);
    return new NextResponse("Could not load the reviewed Spanish captions for The Deadline.", {
      status: 502,
      headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" },
    });
  }
}
