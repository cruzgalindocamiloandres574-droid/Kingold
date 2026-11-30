import assert from "node:assert/strict";
import test from "node:test";
import { getStripeTestConfig } from "./stripe-test-config.ts";

const ENV_KEYS = [
  "NODE_ENV",
  "VERCEL_ENV",
  "CONTEXT",
  "STRIPE_TEST_SUPABASE_PROJECT_REF",
  "NEXT_PUBLIC_SUPABASE_URL",
  "STRIPE_SECRET_KEY",
  "stripe_secret_client",
  "STRIPE_WEBHOOK_SECRET",
  "STRIPE_PRICE_ID",
] as const;

const projectRef = "abcdefghijklmnopqrst";

async function withEnvironment(
  overrides: Record<string, string | undefined>,
  run: () => void | Promise<void>,
) {
  const previous = new Map<string, string | undefined>();
  for (const key of ENV_KEYS) previous.set(key, process.env[key]);

  for (const key of ENV_KEYS) {
    const value = overrides[key];
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }

  try {
    await run();
  } finally {
    for (const key of ENV_KEYS) {
      const value = previous.get(key);
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
}

const validEnvironment = {
  NODE_ENV: "production",
  VERCEL_ENV: "preview",
  STRIPE_TEST_SUPABASE_PROJECT_REF: projectRef,
  NEXT_PUBLIC_SUPABASE_URL: `https://${projectRef}.supabase.co`,
  STRIPE_SECRET_KEY: "sk_test_example",
  STRIPE_WEBHOOK_SECRET: "whsec_example",
  STRIPE_PRICE_ID: "price_example123",
};

test("allows Stripe test billing only on Preview with an isolated Supabase project", async () => {
  await withEnvironment(validEnvironment, () => {
    assert.deepEqual(getStripeTestConfig(), {
      secretKey: "sk_test_example",
      webhookSecret: "whsec_example",
      priceId: "price_example123",
    });
  });
});

test("allows Netlify deploy previews and branch deploys with isolated Supabase", async () => {
  await withEnvironment({
    ...validEnvironment,
    VERCEL_ENV: undefined,
    CONTEXT: "deploy-preview",
  }, () => assert.ok(getStripeTestConfig()));

  await withEnvironment({
    ...validEnvironment,
    VERCEL_ENV: undefined,
    CONTEXT: "branch-deploy",
  }, () => assert.ok(getStripeTestConfig()));
});

test("blocks Vercel and Netlify Production even when the other platform says Preview", async () => {
  await withEnvironment({
    ...validEnvironment,
    VERCEL_ENV: "production",
    CONTEXT: "deploy-preview",
  }, () => assert.equal(getStripeTestConfig(), null));

  await withEnvironment({
    ...validEnvironment,
    VERCEL_ENV: "preview",
    CONTEXT: "production",
  }, () => assert.equal(getStripeTestConfig(), null));

  await withEnvironment({
    ...validEnvironment,
    NODE_ENV: "development",
    VERCEL_ENV: "production",
    CONTEXT: "branch-deploy",
  }, () => assert.equal(getStripeTestConfig(), null));
});

test("blocks production runtime without an explicit preview context", async () => {
  await withEnvironment({
    ...validEnvironment,
    VERCEL_ENV: undefined,
    CONTEXT: undefined,
  }, () => assert.equal(getStripeTestConfig(), null));
});

test("allows local development only with a distinct isolated Supabase project", async () => {
  await withEnvironment({
    ...validEnvironment,
    NODE_ENV: "development",
    VERCEL_ENV: undefined,
  }, () => assert.ok(getStripeTestConfig()));

  await withEnvironment({
    ...validEnvironment,
    NODE_ENV: "development",
    VERCEL_ENV: undefined,
    STRIPE_TEST_SUPABASE_PROJECT_REF: "ptnmewclkvgbzfrlvdow",
    NEXT_PUBLIC_SUPABASE_URL: "https://ptnmewclkvgbzfrlvdow.supabase.co",
  }, () => assert.equal(getStripeTestConfig(), null));
});

test("blocks a Supabase URL that does not match the declared isolated project", async () => {
  await withEnvironment({
    ...validEnvironment,
    NEXT_PUBLIC_SUPABASE_URL: "https://ptnmewclkvgbzfrlvdow.supabase.co",
  }, () => assert.equal(getStripeTestConfig(), null));
});

test("blocks live Stripe keys and incomplete test configuration", async () => {
  await withEnvironment({
    ...validEnvironment,
    STRIPE_SECRET_KEY: "sk_live_example",
  }, () => assert.equal(getStripeTestConfig(), null));

  await withEnvironment({
    ...validEnvironment,
    STRIPE_WEBHOOK_SECRET: undefined,
  }, () => assert.equal(getStripeTestConfig(), null));

  await withEnvironment({
    ...validEnvironment,
    STRIPE_PRICE_ID: undefined,
  }, () => assert.equal(getStripeTestConfig(), null));
});

test("supports only the legacy test-key variable when it contains a test key", async () => {
  await withEnvironment({
    ...validEnvironment,
    STRIPE_SECRET_KEY: undefined,
    stripe_secret_client: "sk_test_legacy",
  }, () => assert.equal(getStripeTestConfig()?.secretKey, "sk_test_legacy"));
});
