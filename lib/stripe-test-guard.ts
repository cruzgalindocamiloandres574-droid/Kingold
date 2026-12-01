const PRODUCTION_SUPABASE_PROJECT_REF = "ptnmewclkvgbzfrlvdow";

/**
 * Stripe uses test API keys, but test-mode webhooks can still write subscription
 * rows. Never allow those writes to target the public Production Supabase DB.
 */
export function isStripeTestRuntimeAllowed(): boolean {
  const isExplicitProduction = process.env.VERCEL_ENV === "production"
    || process.env.CONTEXT === "production";
  if (isExplicitProduction) return false;

  const isVercelPreview = process.env.VERCEL_ENV === "preview";
  const isNetlifyPreview = process.env.CONTEXT === "deploy-preview"
    || process.env.CONTEXT === "branch-deploy";
  if (!isVercelPreview && !isNetlifyPreview && process.env.NODE_ENV !== "development") {
    return false;
  }

  const expectedProjectRef = process.env.STRIPE_TEST_SUPABASE_PROJECT_REF?.trim();
  const configuredSupabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  if (
    !expectedProjectRef
    || !/^[a-z0-9]{20}$/.test(expectedProjectRef)
    || expectedProjectRef === PRODUCTION_SUPABASE_PROJECT_REF
    || !configuredSupabaseUrl
  ) {
    return false;
  }

  try {
    const url = new URL(configuredSupabaseUrl);
    return url.protocol === "https:" && url.hostname === `${expectedProjectRef}.supabase.co`;
  } catch {
    return false;
  }
}
