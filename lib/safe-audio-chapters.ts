export type SafeAudioChapter = {
  title: string;
  startSeconds: number;
  endSeconds: number;
};

const MAX_AUDIO_CHAPTERS = 500;
const MAX_AUDIO_CHAPTER_TITLE_LENGTH = 160;

/**
 * Normalize untrusted chapter metadata before it is rendered in the player.
 * Invalid entries are dropped and the chapter list is bounded for mobile clients.
 */
export function normalizeSafeAudioChapters(value: unknown): SafeAudioChapter[] {
  if (!Array.isArray(value)) return [];

  const chapters: SafeAudioChapter[] = [];
  for (const candidate of value) {
    if (!candidate || typeof candidate !== "object" || Array.isArray(candidate)) continue;

    const chapter = candidate as Record<string, unknown>;
    const title = typeof chapter.title === "string" ? chapter.title.trim() : "";
    const startSeconds = Number(chapter.start_seconds);
    const endSeconds = Number(chapter.end_seconds);

    if (
      !title
      || title.length > MAX_AUDIO_CHAPTER_TITLE_LENGTH
      || !Number.isFinite(startSeconds)
      || !Number.isFinite(endSeconds)
      || startSeconds < 0
      || endSeconds <= startSeconds
    ) {
      continue;
    }

    chapters.push({ title, startSeconds, endSeconds });
    if (chapters.length >= MAX_AUDIO_CHAPTERS) break;
  }

  return chapters;
}
