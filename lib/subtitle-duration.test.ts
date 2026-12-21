import assert from "node:assert/strict";
import test from "node:test";
import { getLastCueEndSeconds } from "./subtitle-duration.ts";

test("reads the end time of the final Spanish subtitle cue", () => {
  const vtt = [
    "WEBVTT",
    "",
    "00:00:01.000 --> 00:00:03.250",
    "Inicio",
    "",
    "00:14:45.000 --> 00:14:48.000",
    "Fin",
    "",
  ].join("\n");

  assert.equal(getLastCueEndSeconds(vtt), 888);
});

test("supports cue settings and timestamps longer than one hour", () => {
  const vtt = [
    "WEBVTT",
    "",
    "00:59:59.000 --> 01:00:01.500 align:end position:90%",
    "Una hora",
    "",
  ].join("\n");

  assert.equal(getLastCueEndSeconds(vtt), 3601.5);
});

test("returns zero when no cue end timestamp is present", () => {
  assert.equal(getLastCueEndSeconds("WEBVTT\n\nTexto sin tiempos\n"), 0);
});

test("uses the last cue rather than the first cue", () => {
  const vtt = [
    "WEBVTT",
    "",
    "00:00:01.000 --> 00:00:02.000",
    "Primero",
    "",
    "00:10:00.000 --> 00:10:05.000",
    "Último",
  ].join("\n");

  assert.equal(getLastCueEndSeconds(vtt), 605);
});
test("recognizes the published partial Sintel subtitle end time", () => {
  const vtt = [
    "WEBVTT",
    "",
    "00:10:26.200 --> 00:10:29.800",
    "Scales...",
  ].join("\n");

  assert.equal(getLastCueEndSeconds(vtt), 629.8);
});

test("recognizes the full Glass Half es-419 subtitle runtime", () => {
  const vtt = [
    "WEBVTT",
    "",
    "00:03:10.040 --> 00:03:13.160",
    "¡¿Tú quieres más?!",
    "",
  ].join("\n");

  assert.equal(getLastCueEndSeconds(vtt), 193.16);
  assert.ok(getLastCueEndSeconds(vtt) >= 193.16 - 0.5);
  assert.ok(getLastCueEndSeconds(vtt) <= 193.16 + 0.5);
});


test("recognizes the verified Latin American Spanish descriptive-caption end time for Spring", () => {
  const vtt = [
    "WEBVTT",
    "",
    "00:07:40.110 --> 00:07:44.000",
    "Nota del traductor: un agradecimiento especial.",
    "",
  ].join("\n");

  assert.equal(getLastCueEndSeconds(vtt), 464);
  assert.ok(getLastCueEndSeconds(vtt) >= 464 - 0.5);
  assert.ok(getLastCueEndSeconds(vtt) <= 464 + 0.5);
});


test("recognizes the final Latin American Spanish dialogue cue for Elephants Dream", () => {
  const vtt = [
    "WEBVTT",
    "",
    "00:08:57.333 --> 00:09:00.000",
    "...lo es.",
    "",
  ].join("\n");

  assert.equal(getLastCueEndSeconds(vtt), 540);
  assert.ok(getLastCueEndSeconds(vtt) >= 540 - 0.5);
  assert.ok(getLastCueEndSeconds(vtt) <= 540 + 0.5);
});


test("recognizes the final reviewed Sprite Fright Spanish subtitle timing", () => {
  const vtt = [
    "WEBVTT",
    "",
    "00:08:50.000 --> 00:08:55.417",
    "Muy bien, Sprites. ¡A quemar los cuerpos y tomar té de menta!",
    "",
  ].join("\n");

  assert.equal(getLastCueEndSeconds(vtt), 535.417);
  assert.ok(getLastCueEndSeconds(vtt) >= 535.417 - 0.5);
  assert.ok(getLastCueEndSeconds(vtt) <= 535.417 + 0.5);
});


test("recognizes the final Spanish descriptive caption for Big Buck Bunny", () => {
  const vtt = [
    "WEBVTT",
    "",
    "00:10:18.808 --> 00:10:25.707",
    "- (Águilas graznando, pájaros cantando) - (Viento susurrando)",
    "",
  ].join("\n");

  assert.equal(getLastCueEndSeconds(vtt), 625.707);
  assert.ok(getLastCueEndSeconds(vtt) >= 625.707 - 0.5);
  assert.ok(getLastCueEndSeconds(vtt) <= 625.707 + 0.5);
});


test("recognizes the complete Spanish subtitle adaptation for Cosmos Laundromat", () => {
  const vtt = [
    "WEBVTT",
    "",
    "00:10:03.833 --> 00:10:06.420",
    "[Música esperanzadora y suave]",
    "",
  ].join("\n");

  assert.equal(getLastCueEndSeconds(vtt), 606.42);
  assert.ok(getLastCueEndSeconds(vtt) >= 606.42 - 0.5);
  assert.ok(getLastCueEndSeconds(vtt) <= 606.42 + 0.5);
});


test("recognizes the final reviewed Spanish descriptive caption for Charge", () => {
  const vtt = [
    "WEBVTT",
    "",
    "00:03:48.042 --> 00:03:52.938",
    "GUARDIA",
    "",
  ].join("\n");

  assert.equal(getLastCueEndSeconds(vtt), 232.938);
  assert.ok(getLastCueEndSeconds(vtt) >= 232.938 - 0.5);
  assert.ok(getLastCueEndSeconds(vtt) <= 232.938 + 0.5);
});


test("recognizes the final Spanish caption cue for The Deadline", () => {
  const vtt = [
    "WEBVTT",
    "",
    "00:00:53.613 --> 00:00:54.853",
    "[música melódica acústica]",
    "",
  ].join("\\n");

  assert.equal(getLastCueEndSeconds(vtt), 54.853);
  assert.ok(getLastCueEndSeconds(vtt) >= 54.853 - 0.5);
  assert.ok(getLastCueEndSeconds(vtt) <= 54.853 + 0.5);
});
