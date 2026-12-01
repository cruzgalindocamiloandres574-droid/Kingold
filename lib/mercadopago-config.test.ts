import assert from "node:assert/strict";
import test from "node:test";
import {
  getMercadoPagoConfig,
  verifyMercadoPagoTestCollector,
  isMercadoPagoZeroDollarCardValidation,
} from "./mercadopago.ts";

const ENV_KEYS = [
  "NODE_ENV",
  "VERCEL_ENV",
  "CONTEXT",
  "NEXT_PUBLIC_SUPABASE_URL",
  "MERCADOPAGO_TEST_SUPABASE_PROJECT_REF",
  "MERCADOPAGO_TEST_ACCESS_TOKEN",
  "MERCADOPAGO_WEBHOOK_SECRET",
  "MERCADOPAGO_TEST_COLLECTOR_ID",
  "MERCADOPAGO_TEST_PAYER_EMAIL",
  "MERCADOPAGO_TEST_CHECKOUT_ENABLED",
] as const;

const projectRef = "aaaaaaaaaaaaaaaaaaaa";

async function withTestEnvironment<T>(overrides: Record<string, string | undefined>, run: () => T | Promise<T>): Promise<T> {
  const previous = new Map<string, string | undefined>();
  for (const key of ENV_KEYS) {
    previous.set(key, process.env[key]);
    delete process.env[key];
  }

  Object.assign(process.env, {
    NODE_ENV: "production",
    VERCEL_ENV: "",
    CONTEXT: "",
    NEXT_PUBLIC_SUPABASE_URL: `https://${projectRef}.supabase.co`,
    MERCADOPAGO_TEST_SUPABASE_PROJECT_REF: projectRef,
    MERCADOPAGO_TEST_ACCESS_TOKEN: "test-access-token",
    MERCADOPAGO_WEBHOOK_SECRET: "test-webhook-secret",
    MERCADOPAGO_TEST_COLLECTOR_ID: "123456789",
    MERCADOPAGO_TEST_PAYER_EMAIL: "test@testuser.com",
    MERCADOPAGO_TEST_CHECKOUT_ENABLED: "true",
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

test("enables checkout only for a Mercado Pago test-buyer email", async () => {
  await withTestEnvironment({ VERCEL_ENV: "preview" }, () => {
    assert.equal(getMercadoPagoConfig()?.checkoutEnabled, true);
  });
  await withTestEnvironment({
    VERCEL_ENV: "preview",
    MERCADOPAGO_TEST_PAYER_EMAIL: "real-customer@example.com",
  }, () => {
    assert.equal(getMercadoPagoConfig()?.checkoutEnabled, false);
  });
  await withTestEnvironment({
    VERCEL_ENV: "preview",
    MERCADOPAGO_TEST_PAYER_EMAIL: "testuser123456789@testuser.co",
  }, () => {
    assert.equal(getMercadoPagoConfig()?.checkoutEnabled, false);
  });
});

test("blocks Mercado Pago tests on Vercel Production", async () => {
  await withTestEnvironment({ VERCEL_ENV: "production" }, () => {
    assert.equal(getMercadoPagoConfig(), null);
  });
});

test("allows Mercado Pago tests on Vercel Preview with a separate Supabase project", async () => {
  await withTestEnvironment({ VERCEL_ENV: "preview" }, () => {
    assert.equal(getMercadoPagoConfig()?.testCollectorId, "123456789");
  });
});

test("allows Mercado Pago tests on Netlify deploy previews and branch deploys", async () => {
  await withTestEnvironment({ CONTEXT: "deploy-preview" }, () => {
    assert.equal(getMercadoPagoConfig()?.testCollectorId, "123456789");
  });
  await withTestEnvironment({ CONTEXT: "branch-deploy" }, () => {
    assert.equal(getMercadoPagoConfig()?.testCollectorId, "123456789");
  });
});

test("blocks Mercado Pago tests outside Preview unless Node is explicitly in development", async () => {
  await withTestEnvironment({ NODE_ENV: "test" }, () => {
    assert.equal(getMercadoPagoConfig(), null);
  });
  await withTestEnvironment({ NODE_ENV: "" }, () => {
    assert.equal(getMercadoPagoConfig(), null);
  });
});

test("blocks Mercado Pago tests on Netlify Production", async () => {
  await withTestEnvironment({ CONTEXT: "production" }, () => {
    assert.equal(getMercadoPagoConfig(), null);
  });
});

test("blocks mixed platform contexts when either platform explicitly reports Production", async () => {
  await withTestEnvironment({ VERCEL_ENV: "production", CONTEXT: "branch-deploy" }, () => {
    assert.equal(getMercadoPagoConfig(), null);
  });
  await withTestEnvironment({ VERCEL_ENV: "preview", CONTEXT: "production" }, () => {
    assert.equal(getMercadoPagoConfig(), null);
  });
  await withTestEnvironment({ NODE_ENV: "development", VERCEL_ENV: "production", CONTEXT: "branch-deploy" }, () => {
    assert.equal(getMercadoPagoConfig(), null);
  });
  await withTestEnvironment({ NODE_ENV: "development", VERCEL_ENV: "preview", CONTEXT: "production" }, () => {
    assert.equal(getMercadoPagoConfig(), null);
  });
});

test("allows local development only with the explicitly isolated Supabase project", async () => {
  await withTestEnvironment({ NODE_ENV: "development" }, () => {
    assert.equal(getMercadoPagoConfig()?.testCollectorId, "123456789");
  });
  await withTestEnvironment({
    NODE_ENV: "development",
    MERCADOPAGO_TEST_SUPABASE_PROJECT_REF: "ptnmewclkvgbzfrlvdow",
    NEXT_PUBLIC_SUPABASE_URL: "https://ptnmewclkvgbzfrlvdow.supabase.co",
  }, () => {
    assert.equal(getMercadoPagoConfig(), null);
  });
  await withTestEnvironment({
    NODE_ENV: "development",
    MERCADOPAGO_TEST_SUPABASE_PROJECT_REF: "",
  }, () => {
    assert.equal(getMercadoPagoConfig(), null);
  });
});

test("verifies the exact test seller ID and Mercado Libre test_user tag", async () => {
  await withTestEnvironment({ VERCEL_ENV: "preview" }, async () => {
    const originalFetch = globalThis.fetch;
    try {
      globalThis.fetch = async () => new Response(
        JSON.stringify({ id: 123456789, nickname: "ANY_NICKNAME", tags: ["test_user"] }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
      assert.equal(await verifyMercadoPagoTestCollector(), "match");

      // A test_user tag alone is insufficient: it must be the exact seller
      // configured for this isolated checkout environment.
      globalThis.fetch = async () => new Response(
        JSON.stringify({ id: 987654321, nickname: "ANY_NICKNAME", tags: ["test_user"] }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
      assert.equal(await verifyMercadoPagoTestCollector(), "mismatch");

      globalThis.fetch = async () => new Response(
        JSON.stringify({ id: 123456789, nickname: "TEST_LOOKING_NAME", tags: ["user_info_verified"] }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
      assert.equal(await verifyMercadoPagoTestCollector(), "mismatch");

      globalThis.fetch = async () => new Response("Unauthorized", { status: 401 });
      assert.equal(await verifyMercadoPagoTestCollector(), "invalid_credentials");

      globalThis.fetch = async () => new Response("Unavailable", { status: 503 });
      assert.equal(await verifyMercadoPagoTestCollector(), "unavailable");
    } finally {
      globalThis.fetch = originalFetch;
    }
  });
});

test("identifies only provider-confirmed zero-dollar card validation payments", () => {
  assert.equal(isMercadoPagoZeroDollarCardValidation({
    operation_type: "card_validation",
    transaction_amount: 0,
  }), true);
  assert.equal(isMercadoPagoZeroDollarCardValidation({
    operation_type: "card_validation",
    transaction_amount: "0",
  }), true);
  assert.equal(isMercadoPagoZeroDollarCardValidation({
    operation_type: "regular_payment",
    transaction_amount: 0,
  }), false);
  assert.equal(isMercadoPagoZeroDollarCardValidation({
    operation_type: "card_validation",
    transaction_amount: 1,
  }), false);
  assert.equal(isMercadoPagoZeroDollarCardValidation({
    operation_type: "card_validation",
  }), false);
  assert.equal(isMercadoPagoZeroDollarCardValidation({
    transaction_amount: 0,
  }), false);
});
