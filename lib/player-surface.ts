type PlayerSurfaceInput = {
  videoUrl?: unknown;
  audioUrl?: unknown;
  readerUrl?: unknown;
  externalEmbedUrl?: unknown;
};

/** Whether opening a selected title can render at least one player surface. */
export function hasPlayerSurface(input: PlayerSurfaceInput): boolean {
  return [input.videoUrl, input.audioUrl, input.readerUrl, input.externalEmbedUrl]
    .some((value) => typeof value === "string" && value.trim().length > 0);
}
