import { NextResponse } from "next/server";
import { getLastCueEndSeconds } from "@/lib/subtitle-duration";

export const runtime = "nodejs";
export const revalidate = 86400;

const CAPTION_SOURCE =
  "https://github.com/ableplayer/ableplayer/blob/b4b17020ddccc8c631b5210927695883b4ea1bc4/media/deadline_captions_es.vtt";
const CAPTION_LICENSE =
  "https://github.com/ableplayer/ableplayer/blob/b4b17020ddccc8c631b5210927695883b4ea1bc4/LICENSE";
const SOURCE_PAGE =
  "https://github.com/ableplayer/ableplayer/blob/b4b17020ddccc8c631b5210927695883b4ea1bc4/demos/deadline.html";
const FILM_SOURCE = "https://morevnaproject.org/shorts/deadline/";
const FILM_LICENSE = "https://creativecommons.org/licenses/by/4.0/";
const EXPECTED_CUE_COUNT = 18;
const EXPECTED_LAST_CUE_SECONDS = 54.853;
const SOURCE_VTT = "WEBVTT\n\n00:00:04.910 --> 00:00:07.870\nBasado en hechos reales.\n\n00:00:14.140 --> 00:00:16.180\n<v Proyecto> ¿Quieres terminarme?\n\n00:00:16.211 --> 00:00:17.851\n<v Niño> En un rato.\n\n00:00:19.041 --> 00:00:20.671\n<v Proyecto> ¿Quizá ahora?\n\n00:00:21.741 --> 00:00:22.840\n<v Niño> No.\n\n00:00:23.195 --> 00:00:24.995\n(FECHA LÍMITE.)\n\n00:00:28.461 --> 00:00:29.590\n<v Proyecto> ¿Y ahora?\n\n00:00:29.590 --> 00:00:31.721\n<v Niño> ¡Oh, sí! ¡Ahora sí!\n\n00:00:33.340 --> 00:00:34.570\n<v Proyecto> Oh!\n\n00:00:35.931 --> 00:00:36.832\n¡Ah!\n\n00:00:36.872 --> 00:00:37.671\n¡Oh!\n\n00:00:37.755 --> 00:00:38.755\n¡Oh!\n\n00:00:39.920 --> 00:00:40.991\n<v Niño> ¡Ya está hecho!\n\n00:00:40.991 --> 00:00:44.431\n<v Proyecto> ¿Por qué eres tan cruel conmigo?\n¡Te odio!\n\n00:00:44.901 --> 00:00:48.143\n<v Niño> ¡Yo también, yo también, querido!\n\n00:00:48.261 --> 00:00:50.231\n[ambos gritan]\n\n00:00:50.231 --> 00:00:52.740\n[música sinfónica]\n\n00:00:53.613 --> 00:00:54.853\n[música melódica acústica]";

function buildVerifiedVtt() {
  const normalized = SOURCE_VTT.replaceAll("\r\n", "\n").replaceAll("\r", "\n").trim();
  if (!normalized.startsWith("WEBVTT")) {
    throw new Error("The embedded Deadline subtitle source is not valid WebVTT.");
  }

  const cueCount = normalized.split("\n").filter((line) =>
    /^[0-9]{2}:[0-9]{2}:[0-9]{2}[.][0-9]{3} --> /.test(line)
  ).length;
  if (cueCount !== EXPECTED_CUE_COUNT) {
    throw new Error("The embedded Deadline subtitle source no longer matches the reviewed 18-cue file.");
  }

  const lastCueSeconds = getLastCueEndSeconds(normalized);
  if (lastCueSeconds < EXPECTED_LAST_CUE_SECONDS - 0.5
    || lastCueSeconds > EXPECTED_LAST_CUE_SECONDS + 0.5) {
    throw new Error("The embedded Deadline subtitles no longer match the reviewed final cue.");
  }

  const attribution = [
    "NOTE",
    "Spanish captions sourced from Able Player Contributors; copyright (c) 2014-2025; MIT license.",
    "Caption source and revision: " + CAPTION_SOURCE,
    "Original film: The Deadline (2018), Morevna Project / Morevna School; Creative Commons Attribution 4.0.",
    "Film credits: original comic by Ilya Goryuch; animation by Tamara Khudyakova; voice and sound by Stas Kholodilin.",
    "Modification: caption source bundled by NOIR VAULT; original wording and timings preserved.",
    "Language note: Spanish subtitles; the source film's English version is not a Latin-American Spanish dub.",
  ].join("\n");

  return {
    vtt: "WEBVTT\n\n" + attribution + "\n\n" + normalized.slice(6).trim() + "\n",
    lastCueSeconds,
  };
}

export async function GET() {
  try {
    const result = buildVerifiedVtt();
    return new NextResponse(result.vtt, {
      headers: {
        "content-type": "text/vtt; charset=utf-8",
        "content-disposition": 'inline; filename="the-deadline-es.vtt"',
        "cache-control": "public, max-age=3600, s-maxage=86400",
        "x-content-type-options": "nosniff",
        "x-subtitle-language": "es",
        "x-subtitle-completeness": "complete-dialogue-and-audio-cues",
        "x-subtitle-cue-count": String(EXPECTED_CUE_COUNT),
        "x-subtitle-last-cue-seconds": String(result.lastCueSeconds),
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
