/**
 * Only index deployments that are explicitly identified as Production.
 * Preview, branch-deploy, deploy-preview, local, and unknown contexts fail closed.
 */
export function isPublicProductionContext(vercelEnv: unknown, netlifyContext: unknown): boolean {
  return vercelEnv === "production" || netlifyContext === "production";
}
