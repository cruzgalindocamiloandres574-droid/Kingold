export function isTransientMediaStatus(status) {
  return Number.isInteger(status) && (
    status === 408 ||
    status === 425 ||
    (status >= 500 && status <= 599)
  );
}

export function classifyNetworkFailure(error) {
  const name = error && typeof error === "object" && "name" in error
    ? String(error.name)
    : "";
  const message = error instanceof Error ? error.message : String(error);
  const timedOut = name === "AbortError" || name === "TimeoutError";

  return {
    inconclusive: true,
    inconclusiveReason: timedOut ? "timeout" : "network",
    error: message || (timedOut ? "Tiempo de espera agotado" : "No se pudo conectar con el proveedor"),
  };
}
