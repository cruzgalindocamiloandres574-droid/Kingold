import type { SupabaseClient } from "@supabase/supabase-js";
import { getSafeAudioUrl, getSafeVideoUrl } from "../safe-media-url.ts";

export const NOIR_MEDIA_SIGNED_URL_TTL_SECONDS = 4 * 60 * 60;

export type NoirStorageReference = {
  bucket: "noir-media";
  path: string;
  kind: "video" | "audio";
};

const OBJECT_PATH_PATTERN =
  /^catalog\/[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\/[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}-[A-Za-z0-9._-]{1,120}$/i;

export function parseNoirStorageReference(metadata: unknown): NoirStorageReference | null {
  if (!metadata || typeof metadata !== "object" || Array.isArray(metadata)) return null;
  const record = metadata as Record<string, unknown>;
  if (
    record.storage_bucket !== "noir-media"
    || typeof record.storage_path !== "string"
    || !OBJECT_PATH_PATTERN.test(record.storage_path)
    || (record.storage_media_type !== "video" && record.storage_media_type !== "audio")
  ) {
    return null;
  }

  return {
    bucket: "noir-media",
    path: record.storage_path,
    kind: record.storage_media_type,
  };
}

/**
 * Create a short-lived URL using the request's own Supabase session.
 * Storage RLS decides whether this viewer may read the file: admins can
 * preview their own uploads, free titles need cleared rights, and Premium
 * media also requires an active subscription.
 */
export async function signNoirStorageMedia(
  supabase: Pick<SupabaseClient, "storage">,
  metadata: unknown,
): Promise<{ kind: "video" | "audio"; url: string } | null> {
  const reference = parseNoirStorageReference(metadata);
  if (!reference) return null;

  const { data, error } = await supabase.storage
    .from(reference.bucket)
    .createSignedUrl(reference.path, NOIR_MEDIA_SIGNED_URL_TTL_SECONDS);

  if (error || !data?.signedUrl) return null;

  const url = data.signedUrl;
  const safeUrl = reference.kind === "video"
    ? getSafeVideoUrl(url)
    : getSafeAudioUrl(url);
  if (!safeUrl) return null;

  return { kind: reference.kind, url: safeUrl };
}
