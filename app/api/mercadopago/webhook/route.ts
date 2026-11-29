import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { NextRequest, NextResponse } from "next/server";
import {
  getMercadoPagoConfig,
  isValidMercadoPagoWebhookSignature,
  mercadoPagoRequest,
  parseNOIRExternalReference,
  MERCADOPAGO_MONTHLY_AMOUNT_COP,
  MERCADOPAGO_CURRENCY,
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
    .select("user_id,status,current_period_end,cancel_at_period_end,cancel_at,canceled_at,mercadopago_external_reference")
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

type SubscriptionSnapshot = {
  status: string;
  current_period_end: string | null;
  cancel_at_period_end: boolean | null;
  cancel_at: string | null;
  canceled_at: string | null;
  mercadopago_external_reference?: string | null;
};

async function writeSubscriptionIfUnchanged(
  admin: ReturnType<typeof getAdminClient>,
  owner: {
    userId: string;
    existing: SubscriptionSnapshot | null;
  },
  preapprovalId: string,
  values: Record<string, unknown>,
): Promise<boolean> {
  if (!owner.existing) {
    const { error } = await admin.from("subscriptions").insert(values);
    if (!error) return true;
    // Another webhook may have inserted this preapproval after our read.
    if (error.code === "23505") return false;
    throw error;
  }

  const snapshot = owner.existing;
  let baseQuery = admin.from("subscriptions")
    .update(values)
    .eq("user_id", owner.userId)
    .eq("mercadopago_preapproval_id", preapprovalId)
    .eq("status", snapshot.status);
  baseQuery = snapshot.cancel_at_period_end === null
    ? baseQuery.is("cancel_at_period_end", null)
    : baseQuery.eq("cancel_at_period_end", Boolean(snapshot.cancel_at_period_end));
  baseQuery = snapshot.cancel_at === null
    ? baseQuery.is("cancel_at", null)
    : baseQuery.eq("cancel_at", snapshot.cancel_at);
  baseQuery = snapshot.canceled_at === null
    ? baseQuery.is("canceled_at", null)
    : baseQuery.eq("canceled_at", snapshot.canceled_at);
  const conditionalQuery = snapshot.current_period_end === null
    ? baseQuery.is("current_period_end", null)
    : baseQuery.eq("current_period_end", snapshot.current_period_end);
  const { data, error } = await conditionalQuery.select("user_id").maybeSingle();
  if (error) throw error;
  return Boolean(data);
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

  let owner = await findUserForPreapproval(admin, preapproval.id, preapproval.external_reference);
  if (!owner) return;

  let persisted = false;
  for (let attempt = 0; attempt < 4; attempt += 1) {
    const existing = owner.existing;
    const currentEnd = existing?.current_period_end || null;
    const paidPeriodStillOpen = hasPaidCurrentPeriod(currentEnd);
    const cancellationRecorded = Boolean(existing?.cancel_at_period_end) || existing?.status === "canceled";
    let status = "incomplete";
    let cancelAtPeriodEnd = false;
    let cancelAt: string | null = null;
    let canceledAt: string | null = null;
    let periodEnd = currentEnd;

    switch (preapproval.status) {
      case "authorized":
      case "pending":
      default:
        if (paidPeriodStillOpen && (existing?.status === "active" || cancellationRecorded)) {
          status = "active";
          cancelAtPeriodEnd = cancellationRecorded;
          cancelAt = cancellationRecorded ? currentEnd : null;
          canceledAt = cancellationRecorded
            ? existing?.canceled_at || new Date().toISOString()
            : null;
        } else if (cancellationRecorded) {
          // A late status event must not reopen a locally confirmed cancellation.
          status = "canceled";
          periodEnd = null;
          canceledAt = existing?.canceled_at || new Date().toISOString();
        } else {
          status = "incomplete";
        }
        break;
      case "paused":
        if (paidPeriodStillOpen) {
          status = "active";
          cancelAtPeriodEnd = true;
          cancelAt = currentEnd;
          canceledAt = existing?.canceled_at || null;
        } else {
          status = existing?.status === "canceled" ? "canceled" : "paused";
          periodEnd = null;
          canceledAt = existing?.canceled_at || null;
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
        canceledAt = existing?.canceled_at || new Date().toISOString();
        break;
    }

    const values = {
      user_id: owner.userId,
      payment_provider: "mercadopago",
      mercadopago_preapproval_id: preapproval.id,
      mercadopago_payer_id: preapproval.payer_id ? String(preapproval.payer_id) : null,
      mercadopago_external_reference: typeof preapproval.external_reference === "string"
        ? preapproval.external_reference
        : existing?.mercadopago_external_reference || null,
      status,
      current_period_end: periodEnd,
      cancel_at_period_end: cancelAtPeriodEnd,
      cancel_at: cancelAt,
      canceled_at: canceledAt,
    };

    persisted = await writeSubscriptionIfUnchanged(admin, owner, preapproval.id, values);
    if (persisted) break;

    // A concurrent invoice/cancellation webhook changed the row. Re-read and
    // recompute rather than overwriting a newer paid period or cancellation.
    owner = await findUserForPreapproval(admin, preapproval.id, preapproval.external_reference);
    if (!owner) return;
  }

  if (!persisted) {
    throw new Error("Could not safely synchronize preapproval after concurrent subscription updates.");
  }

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
  if (!invoice || !invoice.payment) {
    // An approved payment may become searchable as a subscription invoice
    // shortly after the payment resource itself is updated. Do not acknowledge
    // this delivery until it can be reconciled against its canonical invoice.
    if (payment.status === "approved") {
      throw new Error("Approved payment has no canonical authorized-subscription invoice yet; retry webhook delivery.");
    }
    return;
  }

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

  const externalReference = invoice.external_reference || preapproval.external_reference;
  let owner = await findUserForPreapproval(admin, invoice.preapproval_id, externalReference);
  if (!owner) return;

  const approved = invoice.payment?.status === "approved";
  const correctAmount = invoice.currency_id === MERCADOPAGO_CURRENCY
    && Number(invoice.transaction_amount) === MERCADOPAGO_MONTHLY_AMOUNT_COP
    && Number(preapproval.auto_recurring?.transaction_amount) === MERCADOPAGO_MONTHLY_AMOUNT_COP
    && preapproval.auto_recurring?.currency_id === MERCADOPAGO_CURRENCY;
  const authorized = preapproval.status === "authorized";

  if (
    approved
    && correctAmount
    && !authorized
    && !hasPaidCurrentPeriod(owner.existing?.current_period_end)
  ) {
    // A newly approved invoice must not be acknowledged before the provider
    // confirms an authorized preapproval or an already-paid period to preserve.
    throw new Error("Approved invoice has no authorized preapproval or stored paid period yet; retry webhook delivery.");
  }

  if (!approved || !correctAmount || !authorized) {
    let persisted = false;
    for (let attempt = 0; attempt < 4; attempt += 1) {
      const existing = owner.existing;
      const existingEnd = existing?.current_period_end || null;
      const hasPaidPeriod = hasPaidCurrentPeriod(existingEnd);
      const providerCanceled = preapproval.status === "canceled" || preapproval.status === "cancelled";
      const providerPaused = preapproval.status === "paused";
      const cancellationRecorded = Boolean(existing?.cancel_at_period_end) || existing?.status === "canceled";

      // A failed renewal must not revoke a period already paid when the
      // provider still considers the subscription renewable.
      if (hasPaidPeriod && !providerCanceled && !providerPaused) return;

      const values = hasPaidPeriod
        ? {
            user_id: owner.userId,
            payment_provider: "mercadopago",
            mercadopago_preapproval_id: invoice.preapproval_id,
            mercadopago_payer_id: preapproval.payer_id ? String(preapproval.payer_id) : null,
            mercadopago_external_reference: typeof preapproval.external_reference === "string"
              ? preapproval.external_reference
              : existing?.mercadopago_external_reference || null,
            status: "active",
            current_period_end: existingEnd,
            cancel_at_period_end: true,
            cancel_at: existingEnd,
            canceled_at: existing?.canceled_at || (providerCanceled ? new Date().toISOString() : null),
          }
        : {
            user_id: owner.userId,
            payment_provider: "mercadopago",
            mercadopago_preapproval_id: invoice.preapproval_id,
            mercadopago_payer_id: preapproval.payer_id ? String(preapproval.payer_id) : null,
            mercadopago_external_reference: typeof preapproval.external_reference === "string"
              ? preapproval.external_reference
              : existing?.mercadopago_external_reference || null,
            status: providerCanceled || cancellationRecorded
              ? "canceled"
              : providerPaused
                ? "paused"
                : "incomplete",
            current_period_end: null,
            cancel_at_period_end: false,
            cancel_at: null,
            canceled_at: existing?.canceled_at || (providerCanceled || cancellationRecorded ? new Date().toISOString() : null),
          };

      persisted = await writeSubscriptionIfUnchanged(admin, owner, invoice.preapproval_id, values);
      if (persisted) break;

      owner = await findUserForPreapproval(admin, invoice.preapproval_id, externalReference);
      if (!owner) return;
    }

    if (!persisted) {
      throw new Error("Could not safely synchronize unsuccessful invoice after concurrent subscription updates.");
    }
    return;
  }

  const periodEnd = parseFutureDate(preapproval.next_payment_date);
  if (!periodEnd || Date.parse(periodEnd) <= Date.now()) {
    // This is an approved invoice. Do not acknowledge it with HTTP 200 until
    // Mercado Pago supplies an authoritative future billing end; the webhook
    // delivery will be retried and reconciled instead of silently losing access.
    throw new Error("Approved Mercado Pago invoice is missing a valid future billing end; retry webhook delivery.");
  }

  let persisted = false;
  for (let attempt = 0; attempt < 4; attempt += 1) {
    const existing = owner.existing;
    const existingEnd = existing?.current_period_end || null;
    // Out-of-order duplicate invoices must never shorten a newer paid period.
    const safePeriodEnd = hasPaidCurrentPeriod(existingEnd)
      && Date.parse(existingEnd) > Date.parse(periodEnd)
        ? existingEnd
        : periodEnd;

    // The CAS may retry after a concurrent write. Revalidate the selected end
    // on every pass so an elapsed timestamp can never be written as active.
    if (Date.parse(safePeriodEnd) <= Date.now()) {
      throw new Error("Approved Mercado Pago billing end elapsed during synchronization; retry webhook delivery.");
    }

    const cancellationRecorded = Boolean(existing?.cancel_at_period_end) || existing?.status === "canceled";
    const values = {
      user_id: owner.userId,
      payment_provider: "mercadopago",
      mercadopago_preapproval_id: invoice.preapproval_id,
      mercadopago_payer_id: preapproval.payer_id ? String(preapproval.payer_id) : null,
      mercadopago_external_reference: typeof preapproval.external_reference === "string"
        ? preapproval.external_reference
        : existing?.mercadopago_external_reference || null,
      status: "active",
      current_period_end: safePeriodEnd,
      cancel_at_period_end: cancellationRecorded,
      cancel_at: cancellationRecorded ? safePeriodEnd : null,
      canceled_at: cancellationRecorded
        ? existing?.canceled_at || new Date().toISOString()
        : null,
    };

    persisted = await writeSubscriptionIfUnchanged(admin, owner, invoice.preapproval_id, values);
    if (persisted) break;

    owner = await findUserForPreapproval(admin, invoice.preapproval_id, externalReference);
    if (!owner) return;
  }

  if (!persisted) {
    throw new Error("Could not safely synchronize approved invoice after concurrent subscription updates.");
  }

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
