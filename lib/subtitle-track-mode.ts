export type SubtitleTrackMode = "disabled" | "hidden" | "showing";

export interface SubtitleTrackModeTarget {
  mode: SubtitleTrackMode;
}

/**
 * Keep the browser's native text-track modes in sync with the player selector.
 * A selected index of -1 deliberately disables every subtitle track.
 */
export function syncSubtitleTrackModes(
  tracks: readonly SubtitleTrackModeTarget[],
  selectedIndex: number,
): void {
  for (let index = 0; index < tracks.length; index += 1) {
    tracks[index].mode = index === selectedIndex ? "showing" : "disabled";
  }
}
