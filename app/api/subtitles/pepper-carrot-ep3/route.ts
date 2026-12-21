import { NextResponse } from "next/server";
import { getLastCueEndSeconds } from "@/lib/subtitle-duration";

export const runtime = "nodejs";
export const revalidate = 86400;

// Latin American Spanish subtitle adaptation by NOIR VAULT.
// Dialogue and timings were reviewed against the original English audio
// and official automatic English captions. Music-only sections are omitted.
const SOURCE_PAGE = "https://morevnaproject.org/pepper-and-carrot/episode-3/";
const VIDEO_SOURCE =
  "https://commons.wikimedia.org/wiki/File:Pepper%26Carrot_Episode_3_-_The_Secret_Ingredients.ogv";
const LICENSE_URL = "https://creativecommons.org/licenses/by-sa/4.0/";

const CUES: ReadonlyArray<readonly [string, string, string]> = [
  ["00:00:00.000", "00:00:05.000", "Morevna Project, en colaboración con Synfig Animation, presenta..."],
  ["00:00:06.000", "00:00:10.000", "Pepper & Carrot. Episodio 3: Los ingredientes secretos."],
  ["00:00:12.080", "00:00:19.920", "¡Los mejores ingredientes para tus pociones! ¡Carne de raberduck en venta! ¡Pasen, vean y compren!"],
  ["00:00:19.920", "00:00:24.040", "Buenos días, señor. Quisiera ocho estrellas de calabaza, por favor."],
  ["00:00:24.040", "00:00:27.500", "Aquí tiene. Son 60 col."],
  ["00:00:27.500", "00:00:31.880", "Ay, qué pena. Disculpe, entonces solo llevaré cuatro."],
  ["00:00:31.880", "00:00:38.400", "Saludos, buen señor. Prepáreme dos docenas de cada cosa. De primera calidad, como siempre."],
  ["00:00:38.400", "00:00:52.530", "Siempre es un placer atenderla, señorita Azafrán. ¡Miren, es Pepper! ¿Qué tal te va en el campo? Me imagino que el negocio marcha muy bien mientras preparas los ingredientes para el desafío de pociones de mañana."],
  ["00:00:52.540", "00:01:00.780", "¿Un desafío de pociones? ¿Mañana?"],
  ["00:01:00.780", "00:01:03.580", "¡Qué suerte! Todavía tengo todo el día para prepararme."],
  ["00:01:03.580", "00:01:05.580", "¡Vamos a ganar este desafío!"],
  ["00:01:05.580", "00:01:17.060", "¡Eso es! Justo lo que necesito."],
  ["00:01:17.060", "00:01:21.660", "Carrot, prepárate. Buscaremos juntos los ingredientes."],
  ["00:01:21.660", "00:01:29.400", "Primero necesitamos unas perlas de niebla de esas nubes negras."],
  ["00:01:29.400", "00:01:36.980", "Y unas bayas rojas de la selva embrujada."],
  ["00:01:36.980", "00:01:43.480", "Además, cáscaras de huevo del valle del Fénix, en los volcanes."],
  ["00:01:43.480", "00:01:51.080", "Y, por último, una gota de leche de una joven vaca dragón."],
  ["00:01:51.080", "00:02:03.470", "Eso es todo, Carrot. Creo que ya tengo todo lo que necesito."],
  ["00:02:03.472", "00:02:11.782", "Se ve... ¡perfecto!"],
  ["00:02:11.792", "00:02:14.482", "Mmm, el mejor café de todos."],
  ["00:02:14.492", "00:02:22.952", "Con esto podré trabajar toda la noche y preparar la mejor poción para el desafío de mañana."],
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
  let previousEnd = -1;
  const converted = CUES.map(([start, end, text], index) => {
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
    "Spanish (Latin American) subtitle translation/adaptation: NOIR VAULT.",
    "Original animation: Morevna Project, based on Pepper & Carrot by David Revoy.",
    "Original video/source: " + VIDEO_SOURCE,
    "Official episode page: " + SOURCE_PAGE,
    "License: " + LICENSE_URL,
    "Modification: dialogue translated into Latin American Spanish; the source video remains unchanged.",
    "This is a NOIR VAULT adaptation, not an official Spanish translation from Morevna Project.",
    "The final spoken dialogue is subtitled. The remaining end section contains music and credits, with no further dialogue detected.",
  ].join("\n");

  return {
    body: "WEBVTT\n\n" + attribution + "\n\n" + converted.join("\n\n") + "\n",
    cueCount: CUES.length,
    lastCueSeconds: previousEnd,
  };
}

export async function GET() {
  try {
    const result = buildVtt();
    if (result.lastCueSeconds < 140 || result.cueCount !== 21) {
      throw new Error("The Spanish subtitle adaptation does not cover the full reviewed dialogue.");
    }

    return new NextResponse(result.body, {
      headers: {
        "content-type": "text/vtt; charset=utf-8",
        "content-disposition": 'inline; filename="pepper-carrot-episode-3-es-419.vtt"',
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
    console.error("Pepper & Carrot Episode 3 Spanish subtitle adapter failed:", error);
    return new NextResponse("Could not prepare the reviewed Spanish subtitles for Pepper & Carrot Episode 3.", {
      status: 500,
      headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" },
    });
  }
}
