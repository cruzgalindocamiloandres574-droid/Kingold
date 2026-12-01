import assert from "node:assert/strict";
import test from "node:test";
import { isStripeTestRuntimeAllowed } from "./stripe-test-guard.ts";

const ENV_KEYS = [
  "NODE_ENV",
  "VERCEL_ENV",
  "CONTEXT",
  "NEXT_PUBLIC_SUPABASE_URL",
  "STRIPE_TEST_SUPABASE_PROJECT_REF",
] as const;

const isolatedRef = "aaaaaaaaaaaaaaaaaaaa";

async function withTestEnvironment<T>(
  overrides: Record<string, string | undefined>,
  run: () => T | Promise<T>,
): Promise<T> {
  const previous = new Map<string, string | undefined>();
  for (const key of ENV_KEYS) {
    previous.set(key, process.env[key]);
    delete process.env[key];
  }

  Object.assign(process.env, {
    NODE_ENV: "production",
    VERCEL_ENV: "",
    CONTEXT: "",
    NEXT_PUBLIC_SUPABASE_URL: `https://${isolatedRef}.supabase.co`,
    STRIPE_TEST_SUPABASE_PROJECT_REF: isolatedRef,
    ...overrides,
  });

  try {
    return await run();
  } finally {
    for (const key of ENV_KEYS) {
      const value = previous.get(key);
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
}

test("allows Stripe test billing on Vercel Preview with isolated Supabase", async () => {
  await withTestEnvironment({ VERCEL_ENV: "preview" }, () => {
    assert.equal(isStripeTestRuntimeAllowed(), true);
  });
});

test("allows Stripe test billing on Netlify deploy previews and branch deploys", async () => {
  await withTestEnvironment({ CONTEXT: "deploy-preview" }, () => {
    assert.equal(isStripeTestRuntimeAllowed(), true);
  });
  await withTestEnvironment({ CONTEXT: "branch-deploy" }, () => {
    assert.equal(isStripeTestRuntimeAllowed(), true);
  });
});

test("blocks explicit Vercel and Netlify Production contexts", async () => {
  await withTestEnvironment({ VERCEL_ENV: "production" }, () => {
    assert.equal(isStripeTestRuntimeAllowed(), false);
  });
  await withTestEnvironment({ CONTEXT: "production" }, () => {
    assert.equal(isStripeTestRuntimeAllowed(), false);
  });
  await withTestEnvironment({
    NODE_ENV: "development",
    VERCEL_ENV: "production",
    CONTEXT: "branch-deploy",
  }, () => {
    assert.equal(isStripeTestRuntimeAllowed(), false);
  });
  await withTestEnvironment({
    NODE_ENV: "development",
    VERCEL_ENV: "preview",
    CONTEXT: "production",
  }, () => {
    assert.equal(isStripeTestRuntimeAllowed(), false);
  });
});

test("blocks non-preview runtimes unless Node is explicitly in development", async () => {
  await withTestEnvironment({ NODE_ENV: "test" }, () => {
    assert.equal(isStripeTestRuntimeAllowed(), false);
  });
  await withTestEnvironment({ NODE_ENV: "" }, () => {
    assert.equal(isStripeTestRuntimeAllowed(), false);
  });
});

test("blocks production Node runtime outside an explicit Preview context", async () => {
  await withTestEnvironment({ NODE_ENV: "production" }, () => {
    assert.equal(isStripeTestRuntimeAllowed(), false);
  });
});

test("allows local development only with an explicitly isolated Supabase project", async () => {
  await withTestEnvironment({ NODE_ENV: "development" }, () => {
    assert.equal(isStripeTestRuntimeAllowed(), true);
  });
});

test("blocks missing, malformed, or Production Supabase project references", async () => {
  await withTestEnvironment({
    VERCEL_ENV: "preview",
    STRIPE_TEST_SUPABASE_PROJECT_REF: "",
  }, () => {
    assert.equal(isStripeTestRuntimeAllowed(), false);
  });
  await withTestEnvironment({
    VERCEL_ENV: "preview",
    STRIPE_TEST_SUPABASE_PROJECT_REF: "not-a-project-ref",
  }, () => {
    assert.equal(isStripeTestRuntimeAllowed(), false);
  });
  await withTestEnvironment({
    VERCEL_ENV: "preview",
    STRIPE_TEST_SUPABASE_PROJECT_REF: "ptnmewclkvgbzfrlvdow",
    NEXT_PUBLIC_SUPABASE_URL: "https://ptnmewclkvgbzfrlvdow.supabase.co",
  }, () => {
    assert.equal(isStripeTestRuntimeAllowed(), false);
  });
});

test("blocks a Supabase URL that does not match the isolated project reference", async () => {
  await withTestEnvironment({
    VERCEL_ENV: "preview",
    NEXT_PUBLIC_SUPABASE_URL: "https://differentprojectref.supabase.co",
  }, () => {
    assert.equal(isStripeTestRuntimeAllowed(), false);
  });
});
