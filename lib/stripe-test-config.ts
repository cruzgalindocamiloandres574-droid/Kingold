export type StripeTestConfig = {
  secretKey: string;
  webhookSecret: string;
  priceId: string;
};

const PRODUCTION_SUPABASE_PROJECT_REF = "ptnmewclkvgbzfrlvdow";

function isIsolatedStripeTestDatabase(): boolean {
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
    return url.protocol === "https:"
      && !url.username
      && !url.password
      && url.hostname === `${expectedProjectRef}.supabase.co`;
  } catch {
    return false;
  }
}

/**
 * Stripe test billing must never write to the Production Supabase project.
 * Stripe test and live keys both use sk/rk prefixes that identify their mode,
 * but that alone does not isolate the database receiving webhook updates.
 */
export function getStripeTestConfig(): StripeTestConfig | null {
  const isExplicitProduction = process.env.VERCEL_ENV === "production"
    || process.env.CONTEXT === "production";
  if (isExplicitProduction) return null;

  const isVercelPreview = process.env.VERCEL_ENV === "preview";
  const isNetlifyPreview = process.env.CONTEXT === "deploy-preview"
    || process.env.CONTEXT === "branch-deploy";
  if (process.env.NODE_ENV === "production" && !isVercelPreview && !isNetlifyPreview) {
    return null;
  }

  if (!isIsolatedStripeTestDatabase()) return null;

  const secretKey = (process.env.STRIPE_SECRET_KEY || process.env.stripe_secret_client || "").trim();
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET?.trim() || "";
  const priceId = process.env.STRIPE_PRICE_ID?.trim() || "";

  if (!/^(?:sk|rk)_test_/.test(secretKey) || !webhookSecret || !/^price_[A-Za-z0-9]+$/.test(priceId)) {
    return null;
  }

  return { secretKey, webhookSecret, priceId };
}
