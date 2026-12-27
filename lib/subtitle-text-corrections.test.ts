import assert from "node:assert/strict";
import test from "node:test";
import {
  applyReviewedSpanishSubtitleCorrections,
  REVIEWED_SPANISH_CUE_CORRECTIONS,
  REVIEWED_OFFSIDE_SPANISH_CUE_CORRECTIONS,
  applyReviewedOffsideSpanishSubtitleCorrections,
} from "./subtitle-text-corrections.ts";

function createReviewedSource(exclude?: string): string {
  const cues = Object.keys(REVIEWED_SPANISH_CUE_CORRECTIONS)
    .filter((text) => text !== exclude)
    .map((text, index) => [
      String(index + 1),
      "00:00:00.000 --> 00:00:01.000",
      text,
    ].join("\n"));
  return ["WEBVTT", "", "NOTE", "Original contributor credit remains in this note.", "", ...cues].join("\n\n");
}

test("corrects reviewed Spanish cue wording without changing cue IDs or timestamps", () => {
  const source = createReviewedSource();
  const corrected = applyReviewedSpanishSubtitleCorrections(source);
  const sourceTimings = source.match(/^\d{2}:\d{2}:\d{2}\.\d{3}\s+-->\s+\d{2}:\d{2}:\d{2}\.\d{3}$/gm);
  const correctedTimings = corrected.match(/^\d{2}:\d{2}:\d{2}\.\d{3}\s+-->\s+\d{2}:\d{2}:\d{2}\.\d{3}$/gm);
  const sourceIds = source.match(/^\d+$/gm);
  const correctedIds = corrected.match(/^\d+$/gm);

  assert.equal(Object.keys(REVIEWED_SPANISH_CUE_CORRECTIONS).length, 24);
  assert.deepEqual(correctedTimings, sourceTimings);
  assert.deepEqual(correctedIds, sourceIds);
  assert.ok(corrected.includes("un gobernante decretó una ley de recompensas"));
  assert.ok(corrected.includes("nos llenamos de carros con placa par."));
  assert.ok(corrected.includes("incrementaron el número de bajas en los combates con las guerrillas"));
  assert.ok(corrected.includes("Original contributor credit remains in this note."));
  for (const [original, replacement] of Object.entries(REVIEWED_SPANISH_CUE_CORRECTIONS)) {
    assert.ok(corrected.includes(replacement), "missing correction: " + replacement);
    assert.equal(corrected.includes(original), false, "original typo remained: " + original);
  }
});

test("fails closed when a reviewed source cue has changed or disappeared", () => {
  const firstKey = Object.keys(REVIEWED_SPANISH_CUE_CORRECTIONS)[0];
  assert.throws(
    () => applyReviewedSpanishSubtitleCorrections(createReviewedSource(firstKey)),
    /manual editorial review is required/,
  );
});

function createOffsideReviewedSource(exclude?: string): string {
  const cues = Object.keys(REVIEWED_OFFSIDE_SPANISH_CUE_CORRECTIONS)
    .filter((text) => text !== exclude)
    .map((text, index) => [
      String(index + 1),
      "00:00:00.000 --> 00:00:01.000",
      text,
    ].join("\\n"));
  return ["WEBVTT", "", ...cues].join("\\n\\n");
}

test("corrects offside explainer wording while preserving cue IDs and timestamps", () => {
  const source = createOffsideReviewedSource();
  const corrected = applyReviewedOffsideSpanishSubtitleCorrections(source);
  assert.deepEqual(
    corrected.match(/^\\d{2}:\\d{2}:\\d{2}\\.\\d{3}\\s+-->\\s+\\d{2}:\\d{2}:\\d{2}\\.\\d{3}$/gm),
    source.match(/^\\d{2}:\\d{2}:\\d{2}\\.\\d{3}\\s+-->\\s+\\d{2}:\\d{2}:\\d{2}\\.\\d{3}$/gm),
  );
  assert.deepEqual(corrected.match(/^\\d+$/gm), source.match(/^\\d+$/gm));
  assert.ok(corrected.includes("Primero, sigamos la norma al pie de la letra."));
  assert.ok(corrected.includes("Desde 2005, los rebotes no reinician la jugada."));
  assert.ok(corrected.includes("¿Dónde estaba el atacante cuando salió el pase?"));
});

test("fails closed when an offside subtitle source cue changes", () => {
  const firstKey = Object.keys(REVIEWED_OFFSIDE_SPANISH_CUE_CORRECTIONS)[0];
  assert.throws(
    () => applyReviewedOffsideSpanishSubtitleCorrections(createOffsideReviewedSource(firstKey)),
    /manual editorial review is required/,
  );
});
