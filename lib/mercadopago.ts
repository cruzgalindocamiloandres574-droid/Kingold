import { createHmac, timingSafeEqual } from "node:crypto";

const API_BASE = "https://api.mercadopago.com";

export const MERCADOPAGO_MONTHLY_AMOUNT_COP = 20_000;
export const MERCADOPAGO_CURRENCY = "COP";

export type MercadoPagoConfig = {
  accessToken: string;
  webhookSecret: string;
  testCollectorId: string;
  testPayerEmail: string | null;
  checkoutEnabled: boolean;
};

const PRODUCTION_SUPABASE_PROJECT_REF = "ptnmewclkvgbzfrlvdow";

function isIsolatedMercadoPagoTestDatabase(): boolean {
  const expectedProjectRef = process.env.MERCADOPAGO_TEST_SUPABASE_PROJECT_REF?.trim();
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

export function getMercadoPagoConfig(): MercadoPagoConfig | null {
  // Test subscriptions must never be enabled on a production deployment,
  // even if Preview credentials are accidentally copied into Production.
  // Support both Vercel Preview and Netlify deploy-preview/branch-deploy
  // contexts; local development remains guarded by isolated Supabase below.
  const isExplicitProduction = process.env.VERCEL_ENV === "production"
    || process.env.CONTEXT === "production";
  const isVercelPreview = process.env.VERCEL_ENV === "preview";
  const isNetlifyPreview = process.env.CONTEXT === "deploy-preview"
    || process.env.CONTEXT === "branch-deploy";
  if (isExplicitProduction) return null;
  if (!isVercelPreview && !isNetlifyPreview && process.env.NODE_ENV !== "development") {
    return null;
  }

  // Every test runtime, including local development, must use an isolated
  // Supabase project/database. Otherwise a local test webhook could write a
  // fake active subscription into Production and the live RLS policy could
  // grant Premium access.
  if (!isIsolatedMercadoPagoTestDatabase()) {
    return null;
  }

  const accessToken = process.env.MERCADOPAGO_TEST_ACCESS_TOKEN?.trim();
  const webhookSecret = process.env.MERCADOPAGO_WEBHOOK_SECRET?.trim();
  const testCollectorId = process.env.MERCADOPAGO_TEST_COLLECTOR_ID?.trim();
  const testPayerEmail = process.env.MERCADOPAGO_TEST_PAYER_EMAIL?.trim() || null;
  if (!accessToken || !webhookSecret || !testCollectorId || !/^\d+$/.test(testCollectorId)) return null;
  // Test subscriptions must use a provider test account as payer. A normal
  // customer email could otherwise turn a supposedly test checkout into a
  // request involving a real buyer account.
  const isTestPayerEmail = Boolean(testPayerEmail && /^[^\s@]+@testuser\.com$/i.test(testPayerEmail));

  return {
    accessToken,
    webhookSecret,
    testCollectorId,
    testPayerEmail,
    checkoutEnabled: process.env.MERCADOPAGO_TEST_CHECKOUT_ENABLED === "true" && isTestPayerEmail,
  };
}

/**
 * Confirm that the configured test access token belongs to the exact seller
 * account configured for test subscriptions before any provider-side write.
 * Mercado Pago test and production access tokens may share the APP_USR prefix,
 * so the account identity is the useful binding here.
 */
export type MercadoPagoTestCollectorVerification = "match" | "mismatch" | "invalid_credentials" | "unavailable";

/**
 * Verify the authenticated token's seller identity before creating a preapproval.
 * An unavailable identity service is distinct from a confirmed seller mismatch.
 */
export async function verifyMercadoPagoTestCollector(): Promise<MercadoPagoTestCollectorVerification> {
  const config = getMercadoPagoConfig();
  if (!config) return "unavailable";

  try {
    const response = await fetch("https://api.mercadolibre.com/users/me", {
      method: "GET",
      headers: {
        Authorization: `Bearer ${config.accessToken}`,
        Accept: "application/json",
      },
      cache: "no-store",
      signal: AbortSignal.timeout(6_000),
    });
    if (response.status === 401 || response.status === 403) return "invalid_credentials";
    if (!response.ok) return "unavailable";
    const account = await response.json() as { id?: number | string; tags?: string[] };
    if (account.id === undefined || account.id === null || String(account.id) === "") {
      return "unavailable";
    }
    // Mercado Libre identifies generated test accounts with the explicit
    // "test_user" tag in /users/me. A TEST-looking nickname alone is not a
    // reliable environment signal, and APP_USR is shared by both token modes.
    if (!Array.isArray(account.tags) || !account.tags.includes("test_user")) {
      return "mismatch";
    }
    return String(account.id) === config.testCollectorId ? "match" : "mismatch";
  } catch {
    return "unavailable";
  }
}

export class MercadoPagoApiError extends Error {
  readonly status: number;

  constructor(status: number) {
    super(`Mercado Pago API request failed with status ${status}.`);
    this.name = "MercadoPagoApiError";
    this.status = status;
  }
}

export async function mercadoPagoRequest<T>(
  path: string,
  init: RequestInit = {},
  idempotencyKey?: string,
): Promise<T> {
  const config = getMercadoPagoConfig();
  if (!config) throw new Error("Mercado Pago test credentials are not configured.");

  const headers = new Headers(init.headers);
  headers.set("Authorization", `Bearer ${config.accessToken}`);
  headers.set("Accept", "application/json");
  if (init.body) headers.set("Content-Type", "application/json");
  if (idempotencyKey) headers.set("X-Idempotency-Key", idempotencyKey);

  const response = await fetch(API_BASE + path, {
    ...init,
    headers,
    cache: "no-store",
    signal: AbortSignal.timeout(6_000),
  });

  const payload = await response.json().catch(() => null) as T | null;
  if (!response.ok || payload === null) {
    throw new MercadoPagoApiError(response.status);
  }
  return payload;
}

export function isValidMercadoPagoWebhookSignature(
  signature: string | null,
  requestId: string | null,
  dataId: string | null,
  secret: string,
): boolean {
  if (!signature || !requestId || !dataId) return false;

  const fields = new Map<string, string>();
  for (const part of signature.split(",")) {
    const separator = part.indexOf("=");
    if (separator < 1) continue;
    fields.set(part.slice(0, separator).trim(), part.slice(separator + 1).trim());
  }

  const timestamp = fields.get("ts");
  const receivedHex = fields.get("v1");
  if (!timestamp || !receivedHex || !/^[a-f0-9]{64}$/i.test(receivedHex)) return false;

  const manifest = `id:${dataId.trim().toLowerCase()};request-id:${requestId.trim()};ts:${timestamp};`;
  const expected = createHmac("sha256", secret).update(manifest).digest();
  const received = Buffer.from(receivedHex, "hex");
  return received.length === expected.length && timingSafeEqual(received, expected);
}

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function parseNOIRExternalReference(reference: unknown): { userId: string; attemptId: string } | null {
  if (typeof reference !== "string") return null;
  const parts = reference.split(":");
  if (parts.length !== 3 || parts[0] !== "noir-vault") return null;
  const [, userId, attemptId] = parts;
  if (!UUID_PATTERN.test(userId) || !UUID_PATTERN.test(attemptId)) return null;
  return { userId, attemptId };
}

export function getSafeMercadoPagoCheckoutUrl(value: unknown): string | null {
  if (typeof value !== "string") return null;
  try {
    const url = new URL(value);
    const host = url.hostname.toLowerCase();
    const officialHosts = new Set([
      "mercadopago.com", "www.mercadopago.com",
      "mercadopago.com.co", "www.mercadopago.com.co",
      "mercadopago.com.ar", "www.mercadopago.com.ar",
      "mercadopago.com.br", "www.mercadopago.com.br",
      "mercadopago.com.mx", "www.mercadopago.com.mx",
      "mercadopago.cl", "www.mercadopago.cl",
      "mercadopago.com.pe", "www.mercadopago.com.pe",
      "mercadopago.com.uy", "www.mercadopago.com.uy",
    ]);
    if (url.protocol !== "https:" || !officialHosts.has(host) || url.username || url.password) return null;
    return url.toString();
  } catch {
    return null;
  }
}

export function isMercadoPagoZeroDollarCardValidation(payment: {
  operation_type?: unknown;
  transaction_amount?: unknown;
}): boolean {
  const amount = payment.transaction_amount;
  return payment.operation_type === "card_validation"
    && (typeof amount === "number" || typeof amount === "string")
    && Number(amount) === 0;
}
