/**
 * Reviewed editorial corrections for the original es-419 subtitle track of
 * "Cuando las recompensas fallan". Only exact cue text is changed; cue IDs,
 * timestamps, attribution notes and source links remain untouched.
 *
 * The adaptation is distributed under the source subtitle's CC BY-SA 4.0 terms.
 */
export const REVIEWED_SPANISH_CUE_CORRECTIONS = {
  "Cuenta la leyenda que en India durante la ocupación británica en la segunda mitad del siglo 19,": "Cuenta la leyenda que, durante la ocupación británica de India, en la segunda mitad del siglo XIX,",
  "un gobernante endelitó ley de recompensas para erradicar las cobras.": "un gobernante decretó una ley de recompensas para erradicar las cobras.",
  "y así se esperaba reducir la cantidad de estas culebras en la región.": "y así se esperaba reducir la cantidad de cobras en la región.",
  "Esto enfureció a nuestro gobernante que dejó de pagar por cobra muerta": "Esto enfureció a nuestro gobernante, que dejó de pagar por cada cobra muerta,",
  "sin embargo tenemos documentado un caso idéntico que sin duda ocurrió en Vietnam en 1902.": "sin embargo, tenemos documentado un caso idéntico que sin duda ocurrió en Vietnam en 1902.",
  "Ahora contamos primero la historia las cobras que pueden no ser cierta": "Ahora contamos primero la historia de las cobras, que puede no ser cierta,",
  "Le hace situaciones en las que diseñamos un esquema de incentivos": "Hay situaciones en las que diseñamos un esquema de incentivos",
  "como ocurrió con las cobras en India, las ratas en Vietnam, unos cerdos salvajes en E.E.U.U.": "como ocurrió con las cobras en India, las ratas en Vietnam y unos cerdos salvajes en EE. UU.",
  "que incluía una recompensa para ciertas empresas por deshacerse el gas HFC-23.": "que incluía una recompensa para ciertas empresas por deshacerse del gas HFC-23.",
  "siendo el número al final de la placa, par o impar,": "según el número final de la placa, que puede ser par o impar,",
  "el que determina quiénes pueden salir un día y quienes no": "se determina quiénes pueden salir un día y quiénes no.",
  "nos llenamos de carros con placa para.": "nos llenamos de carros con placa par.",
  "Por algo que se llama el principio de planeación": "Esto se debe a algo que se llama el principio de planeación.",
  "aquí en Colombia se castiga a las entidades públicas que no ejecutan toda la plata que pidieron.": "Aquí en Colombia se castiga a las entidades públicas que no ejecutan toda la plata que pidieron.",
  "Es como si el estado dijera": "Es como si el Estado dijera:",
  "\"Usted que no sabe gastar todo lo que pidió más bien le dé menos y guardo esa plata para otra entidad\"": "\"Usted, que no sabe gastar todo lo que pidió, mejor le doy menos y guardo esa plata para otra entidad.\"",
  "¿y cuál es el resultado?": "¿Y cuál es el resultado?",
  "ójala caro, para evitar que les quiten presupuesto para el próximo año.": "ojalá caro, para evitar que les quiten presupuesto para el próximo año.",
  "\"presionados por sus superiores para que mostraran resultados positivos": "\"presionadas por sus superiores para que mostraran resultados positivos",
  "\"se incrementaran el número de bajas en su combate con las guerrillas": "\"incrementaron el número de bajas en los combates con las guerrillas",
  "\"se llevaban por la fuerza a víctimas": "\"se llevaban por la fuerza a las víctimas",
  "\"o la citaban en parajes remotos con promesas falsas": "\"o las citaban en parajes remotos con promesas falsas",
  "Este tema lo sacamos de un episodio de freakonomics el episodio 96.": "Este tema lo sacamos del episodio 96 de Freakonomics.",
  "se vale darle like al vídeo, suscribirse, compartirlo, darle click a la campanita, de todo.": "se vale darle like al vídeo, suscribirse, compartirlo, darle clic a la campanita, de todo."
} as const;

function applyExactReviewedCueCorrections(vtt: string, corrections: Record<string, string>, trackName: string): string {
  if (!vtt.startsWith("WEBVTT")) {
    throw new Error("Reviewed Spanish subtitle corrections require a WebVTT document.");
  }

  const applied = new Map<string, number>();
  const blocks = vtt.replace(/\r\n?/g, "\n").split(/\n{2,}/);
  const correctedBlocks = blocks.map((block) => {
    const lines = block.split("\n");
    const timingIndex = lines.findIndex((line) => /\s-->\s/.test(line));
    if (timingIndex < 0) return block;

    return lines.map((line, index) => {
      if (index <= timingIndex) return line;
      const key = line.trim();
      if (!Object.prototype.hasOwnProperty.call(corrections, key)) {
        return line;
      }

      applied.set(key, (applied.get(key) || 0) + 1);
      return line.replace(key, corrections[key]);
    }).join("\n");
  });

  const missingOrRepeated = Object.keys(corrections)
    .filter((key) => applied.get(key) !== 1);
  if (missingOrRepeated.length > 0) {
    throw new Error(
      `The reviewed ${trackName} subtitle source changed; manual editorial review is required before serving it.`,
    );
  }

  return correctedBlocks.join("\n\n");
}


export function applyReviewedSpanishSubtitleCorrections(vtt: string): string {
  return applyExactReviewedCueCorrections(vtt, REVIEWED_SPANISH_CUE_CORRECTIONS, "Cobra Effect");
}

export const REVIEWED_OFFSIDE_SPANISH_CUE_CORRECTIONS = {
  "Primero, sigamos el pie de la letra.": "Primero, sigamos la norma al pie de la letra.",
  "Y ¿eso qué quiere decir?": "¿Y eso qué quiere decir?",
  "desde el 2005 los rebotes no resetean la jugada.": "Desde 2005, los rebotes no reinician la jugada.",
  "¿en dónde estaba el atacante cuando salió el pase?": "¿Dónde estaba el atacante cuando salió el pase?"
} as const;

export function applyReviewedOffsideSpanishSubtitleCorrections(vtt: string): string {
  return applyExactReviewedCueCorrections(vtt, REVIEWED_OFFSIDE_SPANISH_CUE_CORRECTIONS, "offside explainer");
}
