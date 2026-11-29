import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { NextRequest, NextResponse } from "next/server";
import {
  getMercadoPagoConfig,
  isValidMercadoPagoWebhookSignature,
  mercadoPagoRequest,
  parseNOIRExternalReference,
} from "@/lib/mercadopago";

export const runtime = "nodejs";
// Leave room for the provider's 22-second webhook acknowledgement window.
export const maxDuration = 30;

type Preapproval = {
  id: string;
  collector_id?: number | string;
  status?: string;
  external_reference?: string;
  payer_id?: number | string;
  next_payment_date?: string;
  auto_recurring?: { transaction_amount?: number | string; currency_id?: string };
};

type AuthorizedPayment = {
  id: number | string;
  preapproval_id?: string;
  external_reference?: string;
  currency_id?: string;
  transaction_amount?: number | string;
  payment?: { id?: number | string; status?: string; status_detail?: string };
};

type MercadoPagoPayment = {
  id: number | string;
  status?: string;
  currency_id?: string;
  transaction_amount?: number | string;
};

type AuthorizedPaymentSearch = {
  results?: AuthorizedPayment[];
};

function getAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key || key.startsWith("sb_publishable_")) {
    throw new Error("Mercado Pago webhook server credentials are not configured.");
  }
  return createSupabaseClient(url, key, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

function parseFutureDate(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const timestamp = Date.parse(value);
  return Number.isFinite(timestamp) ? new Date(timestamp).toISOString() : null;
}

function hasPaidCurrentPeriod(value: unknown): boolean {
  if (typeof value !== "string") return false;
  const timestamp = Date.parse(value);
  return Number.isFinite(timestamp) && timestamp > Date.now();
}

function getEventDataId(request: NextRequest): string | null {
  const queryValue = request.nextUrl.searchParams.get("data.id");
  // Mercado Pago signs the data.id query parameter specifically. Do not
  // substitute the body value when it is absent; the validator must verify
  // exactly the identifier that was included in the signed URL.
  if (!queryValue) return null;
  const normalized = queryValue.trim();
  return /^[a-zA-Z0-9_-]{1,100}$/.test(normalized) ? normalized : null;
}

async function findUserForPreapproval(
  admin: ReturnType<typeof getAdminClient>,
  preapprovalId: string,
  externalReference: unknown,
) {
  const { data: existing, error: existingError } = await admin
    .from("subscriptions")
    .select("user_id,status,current_period_end,cancel_at_period_end,mercadopago_external_reference")
    .eq("mercadopago_preapproval_id", preapprovalId)
    .maybeSingle();
  if (existingError) throw existingError;

  const storedReference = existing?.mercadopago_external_reference;
  if (
    existing
    && storedReference
    && typeof externalReference === "string"
    && externalReference !== storedReference
  ) {
    throw new Error("Mercado Pago external reference does not match the stored checkout attempt.");
  }

  const canonicalReference = typeof externalReference === "string"
    ? externalReference
    : storedReference;
  const parsed = parseNOIRExternalReference(canonicalReference);
  if (existing && parsed && existing.user_id !== parsed.userId) {
    throw new Error("Mercado Pago external reference does not match the stored subscription owner.");
  }
  if (!existing && !parsed) {
    console.warn("NOIR ignored Mercado Pago preapproval without a valid NOIR external reference.");
    return null;
  }

  const userId = existing?.user_id || parsed?.userId;
  if (!userId) return null;

  if (!existing) {
    const { data: profile, error: profileError } = await admin
      .from("profiles")
      .select("id")
      .eq("id", userId)
      .maybeSingle();
    if (profileError) throw profileError;
    if (!profile) return null;
  }

  return { existing, userId, parsed };
}

async function storePreapproval(
  admin: ReturnType<typeof getAdminClient>,
  preapproval: Preapproval,
  expectedCollectorId: string,
) {
  if (!preapproval.id) throw new Error("Mercado Pago returned a subscription without an ID.");
  if (String(preapproval.collector_id || "") !== expectedCollectorId) {
    console.warn("NOIR ignored Mercado Pago preapproval from an unexpected seller.");
    return;
  }
  const owner = await findUserForPreapproval(admin, preapproval.id, preapproval.external_reference);
  if (!owner) return;

  const currentEnd = owner.existing?.current_period_end || null;
  const paidPeriodStillOpen = hasPaidCurrentPeriod(currentEnd);
  let status = "incomplete";
  let cancelAtPeriodEnd = false;
  let cancelAt: string | null = null;
  let canceledAt: string | null = null;
  let periodEnd = currentEnd;

  switch (preapproval.status) {
    case "authorized":
      // Authorization alone is not proof that a recurring invoice was paid.
      // Keep an existing, already-paid period; otherwise remain non-entitled.
      status = owner.existing?.status === "active" && paidPeriodStillOpen ? "active" : "incomplete";
      break;
    case "paused":
      // Pausing stops future renewals, but does not erase a period that has
      // already been paid. Keep the entitlement only until that period ends.
      if (paidPeriodStillOpen) {
        status = "active";
        cancelAtPeriodEnd = true;
        cancelAt = currentEnd;
      } else {
        status = "paused";
        periodEnd = null;
      }
      break;
    case "canceled":
    case "cancelled":
      if (paidPeriodStillOpen) {
        status = "active";
        cancelAtPeriodEnd = true;
        cancelAt = currentEnd;
      } else {
        status = "canceled";
        periodEnd = null;
      }
      canceledAt = new Date().toISOString();
      break;
    case "pending":
    default:
      status = owner.existing?.status === "active" && paidPeriodStillOpen ? "active" : "incomplete";
      break;
  }

  const { error } = await admin.from("subscriptions").upsert({
    user_id: owner.userId,
    payment_provider: "mercadopago",
    mercadopago_preapproval_id: preapproval.id,
    mercadopago_payer_id: preapproval.payer_id ? String(preapproval.payer_id) : null,
    mercadopago_external_reference: typeof preapproval.external_reference === "string"
      ? preapproval.external_reference
      : owner.existing ? undefined : null,
    status,
    current_period_end: periodEnd,
    cancel_at_period_end: cancelAtPeriodEnd,
    cancel_at: cancelAt,
    canceled_at: canceledAt,
  }, { onConflict: "mercadopago_preapproval_id" });
  if (error) throw error;

  if (owner.parsed) {
    const { error: releaseError } = await admin.from("checkout_attempts")
      .delete()
      .eq("user_id", owner.userId)
      .eq("attempt_id", owner.parsed.attemptId);
    if (releaseError) throw releaseError;
  }
}

async function processPaymentNotification(
  admin: ReturnType<typeof getAdminClient>,
  paymentId: string,
  expectedCollectorId: string,
) {
  // A payment notification alone is not enough to grant access. Resolve its
  // subscription invoice through Mercado Pago and then use the same strict
  // preapproval, amount, currency and approved-payment checks as the invoice
  // notification path.
  const [payment, search] = await Promise.all([
    mercadoPagoRequest<MercadoPagoPayment>(
      `/v1/payments/${encodeURIComponent(paymentId)}`,
      { method: "GET" },
    ),
    mercadoPagoRequest<AuthorizedPaymentSearch>(
      `/authorized_payments/search?payment_id=${encodeURIComponent(paymentId)}`,
      { method: "GET" },
    ),
  ]);
  if (String(payment.id) !== paymentId) return;
  const invoice = (search.results || []).find(
    (item) => String(item.payment?.id) === paymentId,
  );
  if (!invoice || !invoice.payment) return;

  if (
    payment.currency_id !== invoice.currency_id
    || Number(payment.transaction_amount) !== Number(invoice.transaction_amount)
  ) {
    // A mismatched payment is acknowledged but can never grant Premium.
    return;
  }

  await processAuthorizedPayment(admin, {
    ...invoice,
    payment: {
      ...invoice.payment,
      id: payment.id,
      status: payment.status,
    },
  }, expectedCollectorId);
}

async function processAuthorizedPayment(
  admin: ReturnType<typeof getAdminClient>,
  invoice: AuthorizedPayment,
  expectedCollectorId: string,
) {
  if (!invoice.preapproval_id) return;
  const preapproval = await mercadoPagoRequest<Preapproval>(
    `/preapproval/${encodeURIComponent(invoice.preapproval_id)}`,
    { method: "GET" },
  );

  if (String(preapproval.collector_id || "") !== expectedCollectorId) {
    console.warn("NOIR ignored Mercado Pago invoice from an unexpected seller.");
    return;
  }

  const owner = await findUserForPreapproval(
    admin,
    invoice.preapproval_id,
    invoice.external_reference || preapproval.external_reference,
  );
  if (!owner) return;

  const approved = invoice.payment?.status === "approved";
  const correctAmount = invoice.currency_id === "COP"
    && Number(invoice.transaction_amount) === 20_000
    && Number(preapproval.auto_recurring?.transaction_amount) === 20_000
    && preapproval.auto_recurring?.currency_id === "COP";
  const authorized = preapproval.status === "authorized";

  if (!approved || !correctAmount || !authorized) {
    // A declined or pending invoice never grants access. Do not revoke an
    // already-paid current period while Mercado Pago is retrying a renewal.
    if (!hasPaidCurrentPeriod(owner.existing?.current_period_end)) {
      const { error } = await admin.from("subscriptions").upsert({
        user_id: owner.userId,
        payment_provider: "mercadopago",
        mercadopago_preapproval_id: invoice.preapproval_id,
        mercadopago_external_reference: typeof preapproval.external_reference === "string"
          ? preapproval.external_reference
          : null,
        status: preapproval.status === "paused" ? "paused" : "incomplete",
        current_period_end: null,
        cancel_at_period_end: false,
      }, { onConflict: "mercadopago_preapproval_id" });
      if (error) throw error;
    }
    return;
  }

  const periodEnd = parseFutureDate(preapproval.next_payment_date);
  if (!periodEnd || Date.parse(periodEnd) <= Date.now()) {
    // Never write an active entitlement without an authoritative future end.
    // Preserve an already-paid current period; otherwise keep the account shut.
    if (!hasPaidCurrentPeriod(owner.existing?.current_period_end)) {
      const { error } = await admin.from("subscriptions").upsert({
        user_id: owner.userId,
        payment_provider: "mercadopago",
        mercadopago_preapproval_id: invoice.preapproval_id,
        mercadopago_payer_id: preapproval.payer_id ? String(preapproval.payer_id) : null,
        mercadopago_external_reference: typeof preapproval.external_reference === "string"
          ? preapproval.external_reference
          : null,
        status: "incomplete",
        current_period_end: null,
        cancel_at_period_end: false,
        cancel_at: null,
        canceled_at: null,
      }, { onConflict: "mercadopago_preapproval_id" });
      if (error) throw error;
    }
    return;
  }

  const { error } = await admin.from("subscriptions").upsert({
    user_id: owner.userId,
    payment_provider: "mercadopago",
    mercadopago_preapproval_id: invoice.preapproval_id,
    mercadopago_payer_id: preapproval.payer_id ? String(preapproval.payer_id) : null,
    mercadopago_external_reference: typeof preapproval.external_reference === "string"
      ? preapproval.external_reference
      : null,
    status: "active",
    current_period_end: periodEnd,
    cancel_at_period_end: false,
    cancel_at: null,
    canceled_at: null,
  }, { onConflict: "mercadopago_preapproval_id" });
  if (error) throw error;

  if (owner.parsed) {
    const { error: releaseError } = await admin.from("checkout_attempts")
      .delete()
      .eq("user_id", owner.userId)
      .eq("attempt_id", owner.parsed.attemptId);
    if (releaseError) throw releaseError;
  }
}

export async function POST(request: NextRequest) {
  const config = getMercadoPagoConfig();
  if (!config) return NextResponse.json({ error: "Webhook de Mercado Pago no configurado." }, { status: 503 });

  let body: Record<string, unknown>;
  try {
    const parsed = await request.json();
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("Invalid payload.");
    body = parsed as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Notificación no válida." }, { status: 400 });
  }

  const dataId = getEventDataId(request);
  const signatureIsValid = isValidMercadoPagoWebhookSignature(
    request.headers.get("x-signature"),
    request.headers.get("x-request-id"),
    dataId,
    config.webhookSecret,
  );
  if (!signatureIsValid || !dataId) {
    return NextResponse.json({ error: "Firma de notificación inválida." }, { status: 401 });
  }

  // This integration is explicitly test-only. Refuse live notifications even
  // if the webhook secret was accidentally configured with a production app.
  if (body.live_mode !== false) {
    return NextResponse.json({ error: "Las notificaciones en modo real están deshabilitadas." }, { status: 400 });
  }

  const eventType = typeof body.type === "string"
    ? body.type
    : request.nextUrl.searchParams.get("type") || request.nextUrl.searchParams.get("topic") || "";

  try {
    const admin = getAdminClient();
    if (eventType === "subscription_preapproval") {
      const preapproval = await mercadoPagoRequest<Preapproval>(
        `/preapproval/${encodeURIComponent(dataId)}`,
        { method: "GET" },
      );
      await storePreapproval(admin, preapproval, config.testCollectorId);
    } else if (eventType === "subscription_authorized_payment") {
      const invoice = await mercadoPagoRequest<AuthorizedPayment>(
        `/authorized_payments/${encodeURIComponent(dataId)}`,
        { method: "GET" },
      );
      await processAuthorizedPayment(admin, invoice, config.testCollectorId);
    } else if (eventType === "payment") {
      await processPaymentNotification(admin, dataId, config.testCollectorId);
    }

    // Unknown but correctly signed topics are acknowledged to avoid retry loops.
    return NextResponse.json({ received: true });
  } catch (error) {
    console.error("NOIR Mercado Pago webhook processing failed:", error);
    return NextResponse.json({ error: "No se pudo sincronizar la notificación de Mercado Pago." }, { status: 500 });
  }
}
