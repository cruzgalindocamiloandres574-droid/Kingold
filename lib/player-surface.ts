type PlayerSurfaceInput = {
  videoUrl?: unknown;
  fallbackVideoUrl?: unknown;
  audioUrl?: unknown;
  readerUrl?: unknown;
  externalEmbedUrl?: unknown;
  hasAudioTracks?: boolean;
};

function hasUrl(value: unknown): boolean {
  return typeof value === "string" && value.trim().length > 0;
}

/** Whether a title has playable media suitable for the homepage hero action. */
export function hasFeaturedPlaybackSurface(input: PlayerSurfaceInput): boolean {
  return [
    input.videoUrl,
    input.fallbackVideoUrl,
    input.audioUrl,
    input.externalEmbedUrl,
  ].some(hasUrl) || input.hasAudioTracks === true;
}

/** Whether opening a selected title can render at least one player surface. */
export function hasPlayerSurface(input: PlayerSurfaceInput): boolean {
  return [input.videoUrl, input.fallbackVideoUrl, input.audioUrl, input.readerUrl, input.externalEmbedUrl]
    .some((value) => typeof value === "string" && value.trim().length > 0);
}
