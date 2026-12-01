export type PlayerSourceOptions = {
  videoUrl?: string;
  fallbackVideoUrl?: string;
  audioTrackUrl?: string;
  selectedAudioIndex: number;
  sourceIndex: number;
};

/**
 * Selects a playable video source without treating standalone audio tracks
 * as video chapters when the title has no video source.
 */
export function getActiveVideoUrl({
  videoUrl,
  fallbackVideoUrl,
  audioTrackUrl,
  selectedAudioIndex,
  sourceIndex,
}: PlayerSourceOptions): string | undefined {
  const hasVideoSource = Boolean(videoUrl || fallbackVideoUrl);
  if (hasVideoSource && selectedAudioIndex > 0 && audioTrackUrl) {
    return audioTrackUrl;
  }

  if (sourceIndex === 1 && videoUrl && fallbackVideoUrl) {
    return fallbackVideoUrl;
  }

  return videoUrl || fallbackVideoUrl;
}

/** Standalone multi-track audio uses chapter-style progress; video does not. */
export function hasIndependentAudioChapters(
  videoUrl: string | undefined,
  fallbackVideoUrl: string | undefined,
  audioTrackCount: number,
): boolean {
  return !videoUrl && !fallbackVideoUrl && audioTrackCount > 1;
}
