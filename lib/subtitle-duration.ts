/**
 * Returns the end time of the final valid WebVTT cue in seconds.
 * Returns 0 when no cue timing line can be parsed.
 */
export function getLastCueEndSeconds(vtt: string): number {
  const cueEndings = [
    ...vtt.matchAll(
      /^\s*\d{2,}:\d{2}:\d{2}\.\d{3}\s+-->\s+(\d{2,}):(\d{2}):(\d{2})\.(\d{3})(?:\s+.*)?\s*$/gm,
    ),
  ];
  const lastCue = cueEndings[cueEndings.length - 1];
  if (!lastCue) return 0;

  const hours = Number(lastCue[1]);
  const minutes = Number(lastCue[2]);
  const seconds = Number(lastCue[3]);
  const milliseconds = Number(lastCue[4]);

  if (![hours, minutes, seconds, milliseconds].every(Number.isFinite)) return 0;
  if (minutes > 59 || seconds > 59 || milliseconds > 999) return 0;

  return hours * 3600 + minutes * 60 + seconds + milliseconds / 1000;
}
