import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const revalidate = 86400;

const SOURCE_PAGE =
  "https://morevnaproject.org/2022/11/27/peppercarrot-episode-4/";
const VIDEO_SOURCE =
  "https://peertube.touhoppai.moe/videos/watch/ad7901c1-a469-4fb5-9023-0a7b2ed50b0e";
const LICENSE_URL = "https://creativecommons.org/licenses/by-sa/4.0/";

// Spanish (Latin American) subtitle adaptation by NOIR VAULT.
// Timings were checked against the original English audio and captions.
const CUES: ReadonlyArray<readonly [string, string, string]> = [
  ["00:00:00.000", "00:00:05.350", "Proyecto Morevna, en colaboración con Synfig Animation, presenta:"],
  ["00:00:05.360", "00:00:15.770", "Pepper & Carrot. Episodio 4: Un golpe de genialidad."],
  ["00:00:15.780", "00:00:20.720", "¡Por fin está lista! Con esta poción, ni siquiera Azafrán podrá igualar mi talento."],
  ["00:00:20.720", "00:00:23.720", "¡Tengo que probarla con alguien de inmediato!"],
  ["00:00:23.720", "00:00:27.720", "¿Dónde está mi pequeño ayudante naranja?"],
  ["00:00:28.080", "00:00:35.570", "¿Carrot? ¿Carrot? ¿Dónde estás?"],
  ["00:00:35.570", "00:00:38.370", "No pensé que tendría que usar este truco, pero..."],
  ["00:00:39.730", "00:00:45.970", "¡Michi, michi, michi! ¡Carrot, ven acá, muchacho! ¡Mira lo que te espera!"],
  ["00:01:12.320", "00:01:20.510", "Ah, Carrot, ¡qué gatito tan lindo! Llegas justo cuando más te necesitaba."],
  ["00:01:20.520", "00:01:24.890", "¡Aquí les presento mi obra maestra definitiva!"],
  ["00:01:24.900", "00:01:26.920", "¡La poción de la genialidad!"],
  ["00:01:28.140", "00:01:31.150", "Por favor, toma un sorbo."],
  ["00:01:31.160", "00:01:36.640", "Si funciona, tendrás una gran idea."],
  ["00:01:51.200", "00:01:56.030", "¡Guau, Carrot! ¡Eso es increíble!"],
  ["00:01:56.040", "00:02:03.060", "¡Tenías razón! ¿E? ¿Berenjena? ¿Enciclopedia? ¿Eternidad?"],
  ["00:02:03.070", "00:02:08.630", "¡Oh, no! ¿Qué...? ¿Qué está pasando?"],
  ["00:02:08.640", "00:02:13.250", "¡Carrot! ¡Lo que escribiste no tiene sentido! ¡Esto no tiene sentido!"],
  ["00:02:13.260", "00:02:18.230", "¿Pero cómo que no tiene sentido?"],
  ["00:02:18.240", "00:02:21.000", "¡La poción de la genialidad!"],
  ["00:02:24.000", "00:02:27.000", "¡Nada me sale bien!"],
  ["00:02:31.000", "00:02:35.780", "Bueno, todavía tengo tiempo para inventar otra poción."],
  ["00:02:35.780", "00:02:38.780", "Que descanses, Carrot."],
];

function toSeconds(value: string): number {
  const [hours, minutes, seconds] = value.split(":");
  const [wholeSeconds, milliseconds] = seconds.split(".");
  return Number(hours) * 3600
    + Number(minutes) * 60
    + Number(wholeSeconds)
    + Number(milliseconds) / 1000;
}

function buildVtt(): { body: string; cueCount: number; lastCueSeconds: number } {
  if (CUES.length !== 22) {
    throw new Error("The Spanish subtitle adaptation must contain all 22 reviewed dialogue cues.");
  }

  let previousEnd = -1;
  const cues = CUES.map(([start, end, text], index) => {
    const startSeconds = toSeconds(start);
    const endSeconds = toSeconds(end);
    if (
      !Number.isFinite(startSeconds)
      || !Number.isFinite(endSeconds)
      || startSeconds < previousEnd
      || endSeconds <= startSeconds
      || !text.trim()
    ) {
      throw new Error("Invalid or out-of-order Spanish subtitle cue: " + (index + 1));
    }
    previousEnd = endSeconds;
    return start + " --> " + end + "\n" + text;
  });

  const attribution = [
    "NOTE",
    "Spanish (Latin American) subtitles: translation/adaptation by NOIR VAULT from the original audio of Morevna Project's Pepper & Carrot Episode 4.",
    "Original work and source video: " + VIDEO_SOURCE,
    "Official release information: " + SOURCE_PAGE,
    "License: " + LICENSE_URL,
    "Modification: dialogue translated into Latin American Spanish; source video is presented unchanged.",
    "This is a NOIR VAULT subtitle adaptation, not an official Spanish version from Morevna Project.",
    "Dialogue coverage reviewed through the final spoken line; the remaining end credits contain no further dialogue.",
  ].join("\n");

  return {
    body: "WEBVTT\n\n" + attribution + "\n\n" + cues.join("\n\n") + "\n",
    cueCount: CUES.length,
    lastCueSeconds: previousEnd,
  };
}

export async function GET() {
  try {
    const result = buildVtt();
    if (result.lastCueSeconds < 150) {
      throw new Error("The Spanish subtitles do not reach the final dialogue.");
    }

    return new NextResponse(result.body, {
      headers: {
        "content-type": "text/vtt; charset=utf-8",
        "content-disposition": 'inline; filename="pepper-carrot-episode-4-es-419.vtt"',
        "cache-control": "public, max-age=3600, s-maxage=86400",
        "x-content-type-options": "nosniff",
        "x-subtitle-completeness": "complete",
        "x-subtitle-cue-count": String(result.cueCount),
        "x-subtitle-last-cue-seconds": String(result.lastCueSeconds),
        "x-subtitle-language": "es-419",
        Link: '<' + SOURCE_PAGE + '>; rel="source", <' + VIDEO_SOURCE + '>; rel="video-source", <' + LICENSE_URL + '>; rel="license"',
      },
    });
  } catch (error) {
    console.error("Pepper & Carrot Episode 4 Spanish subtitle adapter failed:", error);
    return new NextResponse("Could not prepare the reviewed Spanish subtitles for Pepper & Carrot Episode 4.", {
      status: 500,
      headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" },
    });
  }
}
