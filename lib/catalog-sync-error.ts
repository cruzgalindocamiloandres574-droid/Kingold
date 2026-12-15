export type CatalogSyncSource = "wikidata" | "librivox" | "librivox-tracks";

export type CatalogSyncErrorSummary = {
  source: CatalogSyncSource;
  errorName: string;
  message: string;
  code?: string;
  status?: number;
};

function redactSensitiveValues(value: string): string {
  return value
    .replace(/\bBearer\s+\S+/gi, "Bearer [redacted]")
    .replace(/([?&](?:access_token|api[_-]?key|apikey|secret|token|key)=)[^&\s]*/gi, "$1[redacted]")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 280);
}

export function summarizeCatalogSyncError(
  source: CatalogSyncSource,
  error: unknown,
): CatalogSyncErrorSummary {
  const record =
    error !== null && typeof error === "object"
      ? (error as Record<string, unknown>)
      : {};

  const rawMessage =
    error instanceof Error
      ? error.message
      : typeof record.message === "string"
        ? record.message
        : "Error de origen o base de datos";

  const rawName =
    error instanceof Error
      ? error.name
      : typeof record.name === "string"
        ? record.name
        : "UnknownError";

  const rawDetails = typeof record.details === "string" ? record.details : "";
  const rawHint = typeof record.hint === "string" ? record.hint : "";
  const diagnosticMessage = [
    rawMessage,
    rawDetails ? "Details: " + rawDetails : "",
    rawHint ? "Hint: " + rawHint : "",
  ].filter(Boolean).join(" · ");

  const summary: CatalogSyncErrorSummary = {
    source,
    errorName: rawName.slice(0, 80),
    message: redactSensitiveValues(diagnosticMessage),
  };

  if (typeof record.code === "string" && /^[A-Za-z0-9_.-]{1,64}$/.test(record.code)) {
    summary.code = record.code;
  }

  const status = typeof record.status === "number"
    ? record.status
    : typeof record.statusCode === "number"
      ? record.statusCode
      : undefined;

  if (typeof status === "number" && Number.isInteger(status) && status >= 100 && status <= 599) {
    summary.status = status;
  }

  return summary;
}
