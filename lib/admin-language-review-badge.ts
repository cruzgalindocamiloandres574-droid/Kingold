export type AdminLanguageReviewState = "verified" | "pending" | "unverified";

export interface AdminLanguageReviewBadge {
  state: AdminLanguageReviewState;
  label: string;
}

/** Explain the evidence state without treating a provider declaration as verification. */
export function getAdminLanguageReviewBadge(
  hasLatinSpanish: unknown,
  contentMetadata: unknown,
): AdminLanguageReviewBadge | null {
  if (hasLatinSpanish !== true) return null;

  const metadata = contentMetadata && typeof contentMetadata === "object" && !Array.isArray(contentMetadata)
    ? contentMetadata as Record<string, unknown>
    : {};
  const verificationStatus = typeof metadata.language_verification_status === "string"
    ? metadata.language_verification_status
    : "";

  if (verificationStatus.startsWith("verified_")) {
    return { state: "verified", label: "AUDIO LATINO VERIFICADO" };
  }
  if (verificationStatus === "pending_audio_sample_review") {
    return { state: "pending", label: "AUDIO DECLARADO · PENDIENTE DE REVISIÓN AUDITIVA" };
  }
  return { state: "unverified", label: "AUDIO DECLARADO · SIN VERIFICACIÓN" };
}
