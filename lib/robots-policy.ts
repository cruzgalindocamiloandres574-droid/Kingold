/**
 * Only index deployments whose configured platform contexts all identify
 * themselves as Production. Unknown and contradictory contexts fail closed.
 */
export function isPublicProductionContext(vercelEnv: unknown, netlifyContext: unknown): boolean {
  const configuredContexts = [vercelEnv, netlifyContext]
    .filter((value): value is string => typeof value === "string" && value.length > 0);

  return configuredContexts.length > 0
    && configuredContexts.every((value) => value === "production");
}
