import { NextResponse } from "next/server";
import { getLastCueEndSeconds } from "@/lib/subtitle-duration";

export const runtime = "nodejs";
export const revalidate = 86400;

const SOURCE_PAGE =
  "https://github.com/morevnaproject-org/subtitles-translation/blob/master/output/morevna-ep3/morevna-ep3-eng.srt";
const SOURCE_HISTORY =
  "https://github.com/morevnaproject-org/subtitles-translation/commits/master/output/morevna-ep3/morevna-ep3-eng.srt";
const LICENSE_URL = "https://creativecommons.org/licenses/by/4.0/";

// Spanish translation/adaptation by NOIR VAULT from the complete English
// caption file. All 59 source timing pairs are retained without gaps.
const CUES: ReadonlyArray<readonly [string, string, string]> = [
  ["00:00:00.360", "00:00:02.400", "Proyecto Morevna..."],
  ["00:00:02.880", "00:00:07.000", "...en colaboración con la Escuela de Arte «Adamant» de Gorno-Altaisk..."],
  ["00:00:07.440", "00:00:09.240", "presenta"],
  ["00:00:26.400", "00:00:30.400", "«Halcón», «Halcón», responde. Habla «Gavilán». ¿Cuál es tu situación?"],
  ["00:00:55.000", "00:00:57.680", "Oiga, oficial, ¿puedo ayudarlo en algo?"],
  ["00:00:59.920", "00:01:01.560", "¡Aléjense, aléjense!"],
  ["00:01:01.720", "00:01:03.600", "¡Soy agente del gobierno!"],
  ["00:01:04.560", "00:01:07.120", "Lo sé, lo sé..."],
  ["00:01:07.840", "00:01:10.560", "Y yo soy el dueño de esta mansión."],
  ["00:01:12.960", "00:01:18.960", "Episodio 3: Bajo tierra"],
  ["00:01:39.480", "00:01:45.040", "Ah, Marya Morevna, de verdad que no lo entiendo. Ni siquiera somos tan ricos..."],
  ["00:01:45.800", "00:01:49.560", "...pero vienen aquí como abejas a..."],
  ["00:01:49.800", "00:01:51.360", "...un panal de miel."],
  ["00:01:51.800", "00:01:53.560", "No soy una abeja, soy «Gavilán»."],
  ["00:01:53.840", "00:01:55.600", "¡Extiende las alas, Gavilán!"],
  ["00:01:58.360", "00:02:00.360", "Pero parece que te estás divirtiendo."],
  ["00:02:00.640", "00:02:02.200", "¡Claro que sí!"],
  ["00:02:02.640", "00:02:05.160", "Pero dime, ¿por qué le aventaste encima mi caja de herramientas favorita?"],
  ["00:02:21.160", "00:02:24.720", "No entiendo qué les hiciste para que te persigan tanto..."],
  ["00:02:25.160", "00:02:27.160", "No tengo idea."],
  ["00:02:27.720", "00:02:29.280", "¿Vas a salir?"],
  ["00:02:29.600", "00:02:32.240", "Voy a una fiesta de motociclistas y no regresaré hasta mañana."],
  ["00:02:32.440", "00:02:35.160", "La cena está en el plato, la leña en el cobertizo y la comida del perro debajo del fregadero..."],
  ["00:02:35.440", "00:02:36.680", "¿Aquí tenemos perros?"],
  ["00:02:36.920", "00:02:41.680", "...si se va la luz, enciende el generador eléctrico y no olvides reiniciar el sistema de defensa antiaérea."],
  ["00:02:41.880", "00:02:44.120", "Aquí tienes las llaves de todas las puertas de la mansión."],
  ["00:02:44.240", "00:02:48.560", "Puedes ir a donde quieras, pero no toques esta llave ni abras esa puerta."],
  ["00:02:48.840", "00:02:49.600", "¿Pero por qué?"],
  ["00:02:49.840", "00:02:52.160", "¡Porque no y punto!"],
  ["00:02:53.360", "00:02:55.120", "Bueno, nos vemos..."],
  ["00:03:11.200", "00:03:15.760", "Entonces, querida, ahora sí puedo divertirme contigo."],
  ["00:03:53.000", "00:03:55.440", "Mmm, parece que esta encantadora velada corre peligro."],
  ["00:04:02.360", "00:04:06.680", "Quédate aquí. Vuelvo enseguida."],
  ["00:04:08.680", "00:04:11.240", "En la puerta dice: «Sótano»."],
  ["00:04:37.200", "00:04:39.400", "¡Ajá! ¡Aquí está!"],
  ["00:04:45.840", "00:04:47.200", "¿Qué?"],
  ["00:04:57.720", "00:04:59.840", "¿Será posible...?"],
  ["00:05:03.120", "00:05:07.080", "...puedes ir a donde quieras, pero no toques esta llave..."],
  ["00:05:53.320", "00:05:55.680", "¡Oigan! ¿Hay alguien aquí?"],
  ["00:05:58.040", "00:06:00.920", "Algo no anda bien con este motor."],
  ["00:06:04.320", "00:06:06.800", "¡Maldita sea!"],
  ["00:06:07.520", "00:06:10.360", "¿Eh? ¿Quién anda ahí?"],
  ["00:06:14.280", "00:06:17.320", "Vamos..."],
  ["00:06:21.520", "00:06:26.280", "Me llamo Iván Tsarévich... y soy muy bueno arreglando cosas."],
  ["00:06:30.040", "00:06:31.640", "Adentro..."],
  ["00:06:38.960", "00:06:41.160", "Ahí..."],
  ["00:06:45.120", "00:06:50.400", "La estructura es bastante inusual. Será todo un reto entrar."],
  ["00:06:51.800", "00:06:54.120", "¡Empecemos!"],
  ["00:06:58.240", "00:07:00.840", "Sí..."],
  ["00:07:03.920", "00:07:06.400", "Excelente..."],
  ["00:07:08.960", "00:07:11.120", "Bien hecho."],
  ["00:07:14.400", "00:07:17.600", "Sin duda, tienes talento..."],
  ["00:07:19.160", "00:07:22.240", "Este no es el más difícil..."],
  ["00:07:22.480", "00:07:26.080", "Aun así, es extraño que cueste tanto abrir esto..."],
  ["00:07:32.560", "00:07:33.720", "Bueno, eso es todo."],
  ["00:07:34.600", "00:07:37.240", "¡Ábrete, sésamo!"],
  ["00:08:00.720", "00:08:05.480", "¿Qué pasa? ¡Ya casi lo logras!"],
  ["00:08:06.160", "00:08:14.520", "No sé... parece que hay un trozo de papel aquí... Voy a quitarlo ahora."],
  ["00:09:34.880", "00:09:36.040", "Oh, no..."],
];

function toSeconds(value: string): number {
  const [hours, minutes, seconds] = value.split(":");
  const [wholeSeconds, milliseconds] = seconds.split(".");
  return Number(hours) * 3600
    + Number(minutes) * 60
    + Number(wholeSeconds)
    + Number(milliseconds) / 1000;
}

function buildVtt(): string {
  if (CUES.length !== 59) {
    throw new Error("The Spanish translation must contain all 59 source cues.");
  }

  let previousEnd = -1;
  const body = CUES.map(([start, end, text], index) => {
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
  }).join("\n\n");

  const attribution = [
    "NOTE",
    "Spanish translation/adaptation: NOIR VAULT, based on the English captions published by Morevna Project subtitles-translation community.",
    "English source captions: " + SOURCE_PAGE,
    "Source history: " + SOURCE_HISTORY,
    "Source and translated captions license: CC BY 4.0.",
    "Modification: English caption text translated into Spanish; all 59 original timing pairs retained.",
    "This is a NOIR VAULT translation, not an official Spanish translation by Morevna Project.",
  ].join("\n");

  return "WEBVTT\n\n" + attribution + "\n\n" + body + "\n";
}

export async function GET() {
  try {
    const vtt = buildVtt();
    const lastCueSeconds = getLastCueEndSeconds(vtt);
    if (lastCueSeconds < 9 * 60) {
      throw new Error("Spanish captions do not reach the final source dialogue cue.");
    }

    return new NextResponse(vtt, {
      headers: {
        "content-type": "text/vtt; charset=utf-8",
        "content-disposition": 'inline; filename="morevna-episode-3-es.vtt"',
        "cache-control": "public, max-age=3600, s-maxage=86400",
        "x-content-type-options": "nosniff",
        "x-subtitle-language": "es",
        "x-subtitle-completeness": "complete",
        "x-subtitle-cue-count": String(CUES.length),
        "x-subtitle-last-cue-seconds": String(lastCueSeconds),
        Link: '<' + SOURCE_PAGE + '>; rel="source", <' + SOURCE_HISTORY + '>; rel="history", <' + LICENSE_URL + '>; rel="license"',
      },
    });
  } catch (error) {
    console.error("Morevna Episode 3 Spanish subtitle adapter failed:", error);
    return new NextResponse("Could not prepare the complete Spanish subtitles for Morevna Episode 3.", {
      status: 500,
      headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" },
    });
  }
}
