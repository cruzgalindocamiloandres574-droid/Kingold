import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { addOneMonthPreservingLocalTime, getInvoicePaidPeriodEnd, getNextUnpaidInstallmentDate } from "@/lib/billing-period";
import { NextRequest, NextResponse } from "next/server";
import {
  getMercadoPagoConfig,
  isValidMercadoPagoWebhookSignature,
  mercadoPagoRequest,
  verifyMercadoPagoTestCollector,
  isMercadoPagoZeroDollarCardValidation,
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
  version?: number;
  external_reference?: string;
  payer_id?: number | string;
  next_payment_date?: string;
  auto_recurring?: {
    frequency?: number;
    frequency_type?: string;
    transaction_amount?: number | string;
    currency_id?: string;
  };
};

type AuthorizedPayment = {
  id: number | string;
  preapproval_id?: string;
  type?: string;
  status?: string;
  summarized?: string;
  external_reference?: string;
  date_created?: string;
  debit_date?: string;
  currency_id?: string;
  transaction_amount?: number | string;
  payment?: { id?: number | string; status?: string; status_detail?: string };
};

type MercadoPagoPayment = {
  id: number | string;
  status?: string;
  currency_id?: string;
  transaction_amount?: number | string;
  operation_type?: string;
};

type AuthorizedPaymentSearch = {
  results?: AuthorizedPayment[];
  paging?: {
    offset?: number;
    limit?: number;
    total?: number;
  };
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

function hasPaidCurrentPeriod(value: unknown): boolean {
  if (typeof value !== "string") return false;
  const timestamp = Date.parse(value);
  return Number.isFinite(timestamp) && timestamp > Date.now();
}

function getPreapprovalVersion(preapproval: Preapproval): number | null {
  const version = preapproval.version;
  return typeof version === "number" && Number.isSafeInteger(version) && version >= 0
    ? version
    : null;
}

function isOlderPreapprovalSnapshot(
  preapproval: Preapproval,
  existing: SubscriptionSnapshot | null | undefined,
): boolean {
  const storedVersion = existing?.mercadopago_preapproval_version;
  const incomingVersion = getPreapprovalVersion(preapproval);
  const providerCanceled = preapproval.status === "canceled" || preapproval.status === "cancelled";
  // A canonical GET that confirms cancellation remains authoritative even
  // when Mercado Pago omits version; do not discard a terminal state solely
  // because the optional version field is absent.
  if (providerCanceled && incomingVersion === null) return false;
  return storedVersion !== null
    && storedVersion !== undefined
    && (incomingVersion === null || incomingVersion < storedVersion);
}

function nextPreapprovalVersion(
  preapproval: Preapproval,
  existing: SubscriptionSnapshot | null | undefined,
): number | null {
  const storedVersion = existing?.mercadopago_preapproval_version ?? null;
  const incomingVersion = getPreapprovalVersion(preapproval);
  if (incomingVersion === null) return storedVersion;
  return storedVersion === null ? incomingVersion : Math.max(storedVersion, incomingVersion);
}

async function getNextScheduledInvoiceDate(
  invoice: AuthorizedPayment,
): Promise<string | null> {
  if (!invoice.preapproval_id || !invoice.debit_date) return null;

  const pageSize = 100;
  const maximumPages = 2;
  const deadline = Date.now() + 14_000;
  const seenIds = new Set<string>();
  const invoices: AuthorizedPayment[] = [];
  let offset = 0;
  let expectedTotal: number | null = null;

  for (let page = 0; page < maximumPages; page += 1) {
    // Each provider request has a 6-second timeout; preserve time for the
    // webhook's database compare-and-swap and acknowledgement.
    if (Date.now() + 6_500 >= deadline) return null;
    const response: AuthorizedPaymentSearch = await mercadoPagoRequest<AuthorizedPaymentSearch>(
      `/authorized_payments/search?preapproval_id=${encodeURIComponent(invoice.preapproval_id)}&limit=${pageSize}&offset=${offset}`,
      { method: "GET" },
    );
    if (
      !Array.isArray(response.results)
      || !response.paging
      || !Number.isSafeInteger(response.paging.offset)
      || response.paging.offset !== offset
      || !Number.isSafeInteger(response.paging.total)
      || (response.paging.total as number) < 0
      || (expectedTotal !== null && response.paging.total !== expectedTotal)
    ) {
      return null;
    }

    expectedTotal = response.paging.total as number;
    if (response.results.length === 0 && invoices.length < expectedTotal) return null;
    for (const item of response.results) {
      if (
        !item
        || item.id === null
        || item.id === undefined
        || !item.preapproval_id
        || item.preapproval_id !== invoice.preapproval_id
      ) {
        return null;
      }
      const id = String(item.id);
      if (!id || seenIds.has(id)) return null;
      seenIds.add(id);
      invoices.push(item);
    }

    if (invoices.length > expectedTotal) return null;
    if (invoices.length === expectedTotal) {
      return getNextUnpaidInstallmentDate(
        {
          id: invoice.id,
          preapproval_id: invoice.preapproval_id,
          debit_date: invoice.debit_date,
        },
        invoices,
      );
    }

    offset += response.results.length;
  }

  // Do not infer an entitlement boundary from a partial invoice history.
  return null;
}

async function getInvoicePeriodEnd(
  invoice: AuthorizedPayment,
  preapproval: Preapproval,
): Promise<string | null> {
  if (
    preapproval.auto_recurring?.frequency !== 1
    || preapproval.auto_recurring?.frequency_type !== "months"
    || typeof invoice.debit_date !== "string"
  ) {
    return null;
  }

  // When recurring charges are stopped, preserve only the month actually paid.
  if (preapproval.status === "paused" || preapproval.status === "canceled" || preapproval.status === "cancelled") {
    return addOneMonthPreservingLocalTime(invoice.debit_date);
  }
  if (preapproval.status !== "authorized") return null;

  // On an active subscription, use the provider's next unpaid scheduled
  // invoice, not the preapproval's mutable next_payment_date. Retry attempts
  // can move this invoice's debit date without moving the remaining schedule.
  const nextInstallmentDate = await getNextScheduledInvoiceDate(invoice);
  return getInvoicePaidPeriodEnd(invoice.debit_date, nextInstallmentDate);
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
    .select("user_id,status,current_period_end,cancel_at_period_end,cancel_at,canceled_at,mercadopago_external_reference,mercadopago_preapproval_version")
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
  mercadopago_preapproval_version: number | null;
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
  baseQuery = snapshot.mercadopago_preapproval_version === null
    ? baseQuery.is("mercadopago_preapproval_version", null)
    : baseQuery.eq("mercadopago_preapproval_version", snapshot.mercadopago_preapproval_version);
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
    if (isOlderPreapprovalSnapshot(preapproval, existing)) {
      // A delayed provider notification must never revert a newer pause,
      // cancellation, or reactivation already stored for this preapproval.
      return;
    }
    const currentEnd = existing?.current_period_end || null;
    const paidPeriodStillOpen = hasPaidCurrentPeriod(currentEnd);
    // cancel_at_period_end is also used for a reversible pause. canceled_at
    // (or a terminal canceled row) is the durable signal of real cancellation.
    const confirmedCancellation = Boolean(existing?.canceled_at) || existing?.status === "canceled";
    let status = "incomplete";
    let cancelAtPeriodEnd = false;
    let cancelAt: string | null = null;
    let canceledAt: string | null = null;
    let periodEnd = currentEnd;

    switch (preapproval.status) {
      case "authorized":
        if (paidPeriodStillOpen && existing?.status === "active") {
          status = "active";
          // Reactivating a paused subscription clears the reversible pause.
          // A previously confirmed cancellation remains in effect locally.
          cancelAtPeriodEnd = confirmedCancellation;
          cancelAt = confirmedCancellation ? currentEnd : null;
          canceledAt = confirmedCancellation ? existing?.canceled_at || new Date().toISOString() : null;
        } else if (confirmedCancellation) {
          status = "canceled";
          periodEnd = null;
          canceledAt = existing?.canceled_at || new Date().toISOString();
        } else {
          status = "incomplete";
          periodEnd = null;
        }
        break;
      case "pending":
      default:
        if (paidPeriodStillOpen && existing?.status === "active") {
          status = "active";
          // Pending/unknown events cannot clear either an existing pause or
          // a confirmed cancellation. Preserve the current local markers.
          cancelAtPeriodEnd = Boolean(existing?.cancel_at_period_end);
          cancelAt = existing?.cancel_at || (cancelAtPeriodEnd ? currentEnd : null);
          canceledAt = existing?.canceled_at || null;
        } else if (confirmedCancellation) {
          status = "canceled";
          periodEnd = null;
          canceledAt = existing?.canceled_at || new Date().toISOString();
        } else {
          status = "incomplete";
          periodEnd = null;
        }
        break;
      case "paused":
        if (paidPeriodStillOpen) {
          status = "active";
          cancelAtPeriodEnd = true;
          cancelAt = currentEnd;
          canceledAt = existing?.canceled_at || null;
        } else if (confirmedCancellation) {
          status = "canceled";
          periodEnd = null;
          canceledAt = existing?.canceled_at || new Date().toISOString();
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
      mercadopago_preapproval_version: nextPreapprovalVersion(preapproval, existing),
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
    // Mercado Pago can emit a payment notification for its zero-dollar card
    // validation during credential storage. It is not a recurring invoice and
    // must never create entitlement. A zero amount plus the provider-returned
    // operation_type is the required positive identification; every other
    // approved payment remains retryable until its canonical invoice appears.
    if (
      payment.status === "approved"
      && isMercadoPagoZeroDollarCardValidation(payment)
    ) {
      console.info("NOIR acknowledged a verified Mercado Pago zero-dollar card-validation payment without granting subscription access.");
      return;
    }
    if (payment.status === "approved") {
      throw new Error("Approved payment has no canonical authorized-subscription invoice yet; retry webhook delivery.");
    }
    return;
  }

  if (payment.status !== invoice.payment.status) {
    // The payment and invoice APIs can briefly expose different snapshots.
    // Never replace the invoice status with a conflicting payment status.
    throw new Error("Mercado Pago payment and authorized invoice statuses disagree; retry webhook delivery.");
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

  // The preapproval is the canonical subscription object and owns the
  // NOIR checkout-attempt reference. An invoice is a separate provider resource;
  // never use its auxiliary external_reference to select an owner or release a
  // checkout lock. If the preapproval omits the field, owner lookup may safely
  // fall back to the reference already stored with that preapproval.
  const externalReference = typeof preapproval.external_reference === "string"
    ? preapproval.external_reference
    : null;
  let owner = await findUserForPreapproval(admin, invoice.preapproval_id, externalReference);
  if (!owner) return;

  const approved = invoice.payment?.status === "approved";
  // The invoice is the historical record of what was actually charged.
  // Do not reject an already-paid invoice because the seller later changed
  // the current recurring amount on the preapproval.
  const correctAmount = invoice.currency_id === MERCADOPAGO_CURRENCY
    && Number(invoice.transaction_amount) === MERCADOPAGO_MONTHLY_AMOUNT_COP;
  const authorized = preapproval.status === "authorized";
  const providerPaused = preapproval.status === "paused";
  const providerCanceled = preapproval.status === "canceled" || preapproval.status === "cancelled";
  const invoicePeriodEnd = approved && correctAmount
    ? await getInvoicePeriodEnd(invoice, preapproval)
    : null;

  if (isOlderPreapprovalSnapshot(preapproval, owner.existing)) {
    // A provider snapshot older than the stored version cannot change status.
    // Keep an approved invoice retryable until its own paid period is recorded.
    if (approved && correctAmount && invoicePeriodEnd && Date.parse(invoicePeriodEnd) > Date.now()) {
      const storedEnd = owner.existing?.current_period_end;
      if (storedEnd && Date.parse(storedEnd) >= Date.parse(invoicePeriodEnd)) {
        // The invoice period is already durable. Release only the lock encoded
        // by this preapproval so an acknowledged retry cannot strand checkout.
        if (owner.parsed) {
          const { error: releaseError } = await admin.from("checkout_attempts")
            .delete()
            .eq("user_id", owner.userId)
            .eq("attempt_id", owner.parsed.attemptId);
          if (releaseError) throw releaseError;
        }
        return;
      }
      throw new Error("Mercado Pago preapproval snapshot is older than the stored version; retry invoice reconciliation.");
    }
    if (approved && correctAmount && !invoicePeriodEnd) {
      throw new Error("Approved Mercado Pago invoice has no valid billing period; retry webhook delivery.");
    }
    return;
  }

  if (approved && correctAmount && !authorized && !providerCanceled && !providerPaused) {
    if (!invoicePeriodEnd) {
      throw new Error("Approved Mercado Pago invoice is missing a valid debit date or monthly recurrence; retry webhook delivery.");
    }
    if (Date.parse(invoicePeriodEnd) <= Date.now()) return;
    const storedEnd = owner.existing?.current_period_end;
    if (storedEnd && Date.parse(storedEnd) >= Date.parse(invoicePeriodEnd)) {
      // The paid period represented by this invoice was already synchronized.
      return;
    }
    // An earlier open period does not prove that this renewal was persisted.
    // Return non-2xx so Mercado Pago can redeliver after authorization changes.
    throw new Error("Approved renewal period is not yet recorded for the stored pending preapproval; retry webhook delivery.");
  }

  const approvedCanceledPeriodUnknown = approved && correctAmount && providerCanceled && !invoicePeriodEnd;

  if (!approved || !correctAmount || (!authorized && !providerPaused && !providerCanceled) || (providerCanceled && !invoicePeriodEnd)) {
    let persisted = false;
    for (let attempt = 0; attempt < 4; attempt += 1) {
      const existing = owner.existing;
      if (isOlderPreapprovalSnapshot(preapproval, existing)) {
        if (approvedCanceledPeriodUnknown) {
          throw new Error("Approved canceled Mercado Pago invoice has no known paid period; keep reconciliation retryable.");
        }
        return;
      }
      const existingEnd = existing?.current_period_end || null;
      const hasPaidPeriod = hasPaidCurrentPeriod(existingEnd);
      const providerCanceled = preapproval.status === "canceled" || preapproval.status === "cancelled";
      const providerPaused = preapproval.status === "paused";
      const cancellationRecorded = Boolean(existing?.canceled_at) || existing?.status === "canceled";

      // A failed renewal must not revoke a period already paid when the
      // provider still considers the subscription renewable. Still persist the
      // observed provider version: otherwise a delayed older pause notification
      // could pass the stale-snapshot check and overwrite this newer authorization.
      if (hasPaidPeriod && !providerCanceled && !providerPaused) {
        let versionPersisted = false;
        for (let versionAttempt = 0; versionAttempt < 4; versionAttempt += 1) {
          const versionSnapshot = owner.existing;
          const versionValues = {
            user_id: owner.userId,
            payment_provider: "mercadopago",
            mercadopago_preapproval_id: invoice.preapproval_id,
            mercadopago_payer_id: preapproval.payer_id ? String(preapproval.payer_id) : null,
            mercadopago_external_reference: typeof externalReference === "string"
              ? externalReference
              : versionSnapshot?.mercadopago_external_reference || null,
            status: versionSnapshot?.status || "active",
            current_period_end: versionSnapshot?.current_period_end || null,
            cancel_at_period_end: Boolean(versionSnapshot?.cancel_at_period_end),
            cancel_at: versionSnapshot?.cancel_at || null,
            canceled_at: versionSnapshot?.canceled_at || null,
            mercadopago_preapproval_version: nextPreapprovalVersion(preapproval, versionSnapshot),
          };
          versionPersisted = await writeSubscriptionIfUnchanged(
            admin,
            owner,
            invoice.preapproval_id,
            versionValues,
          );
          if (versionPersisted) break;

          owner = await findUserForPreapproval(admin, invoice.preapproval_id, externalReference);
          if (!owner) return;
        }
        if (!versionPersisted) {
          throw new Error("Could not safely persist the newer Mercado Pago authorization version after a failed invoice.");
        }
        return;
      }

      const values = hasPaidPeriod
        ? {
            user_id: owner.userId,
            payment_provider: "mercadopago",
            mercadopago_preapproval_id: invoice.preapproval_id,
            mercadopago_payer_id: preapproval.payer_id ? String(preapproval.payer_id) : null,
            mercadopago_external_reference: typeof externalReference === "string"

              ? externalReference

              : existing?.mercadopago_external_reference || null,
            status: "active",
            current_period_end: existingEnd,
            cancel_at_period_end: true,
            cancel_at: existingEnd,
            canceled_at: existing?.canceled_at || (providerCanceled ? new Date().toISOString() : null),
            mercadopago_preapproval_version: nextPreapprovalVersion(preapproval, existing),
          }
        : {
            user_id: owner.userId,
            payment_provider: "mercadopago",
            mercadopago_preapproval_id: invoice.preapproval_id,
            mercadopago_payer_id: preapproval.payer_id ? String(preapproval.payer_id) : null,
            mercadopago_external_reference: typeof externalReference === "string"

              ? externalReference

              : existing?.mercadopago_external_reference || null,
            // Keep an approved-but-unpriced canceled invoice in a blocking
            // reconciliation state until a valid paid period can be recorded
            // or confirmed elapsed. This prevents overlapping replacement billing.
            status: approvedCanceledPeriodUnknown
              ? "incomplete"
              : providerCanceled || cancellationRecorded
                ? "canceled"
                : providerPaused
                  ? "paused"
                  : "incomplete",
            current_period_end: null,
            cancel_at_period_end: false,
            cancel_at: null,
            canceled_at: existing?.canceled_at || (providerCanceled || cancellationRecorded ? new Date().toISOString() : null),
            mercadopago_preapproval_version: nextPreapprovalVersion(preapproval, existing),
          };

      persisted = await writeSubscriptionIfUnchanged(admin, owner, invoice.preapproval_id, values);
      if (persisted) break;

      owner = await findUserForPreapproval(admin, invoice.preapproval_id, externalReference);
      if (!owner) return;
    }

    if (!persisted) {
      throw new Error("Could not safely synchronize unsuccessful invoice after concurrent subscription updates.");
    }

    if (providerCanceled && !approvedCanceledPeriodUnknown
      && !hasPaidCurrentPeriod(owner.existing?.current_period_end || null) && owner.parsed) {
      const { error: releaseError } = await admin.from("checkout_attempts")
        .delete()
        .eq("user_id", owner.userId)
        .eq("attempt_id", owner.parsed.attemptId);
      if (releaseError) throw releaseError;
    }
    if (approvedCanceledPeriodUnknown) {
      throw new Error("Approved Mercado Pago invoice period is still unknown; retry webhook delivery without granting access.");
    }
    return;
  }

  const periodEnd = invoicePeriodEnd;
  if (!periodEnd) {
    // An approved invoice without its own valid billing date cannot safely
    // identify the period it paid. Keep the webhook retryable.
    throw new Error("Approved Mercado Pago invoice is missing a valid debit date or monthly recurrence; retry webhook delivery.");
  }
  if (Date.parse(periodEnd) <= Date.now()) {
    // An elapsed invoice grants no new access. If its canonical preapproval is
    // canceled, still persist that terminal state so checkout is not blocked
    // by an incomplete row waiting for the 24-hour cleanup window.
    if (!providerCanceled) return;

    let persistedCancellation = false;
    for (let attempt = 0; attempt < 4; attempt += 1) {
      const existing = owner.existing;
      if (isOlderPreapprovalSnapshot(preapproval, existing)) {
        if (existing?.status === "canceled" || existing?.canceled_at) return;
        throw new Error("Older Mercado Pago snapshot cannot record cancellation; retry webhook delivery.");
      }

      // Preserve a different, still-future period that was already paid. The
      // expired invoice itself is never used to create or extend entitlement.
      const existingEnd = existing?.current_period_end || null;
      const retainsExistingAccess = hasPaidCurrentPeriod(existingEnd);
      const values = {
        user_id: owner.userId,
        payment_provider: "mercadopago",
        mercadopago_preapproval_id: invoice.preapproval_id,
        mercadopago_payer_id: preapproval.payer_id ? String(preapproval.payer_id) : null,
        mercadopago_external_reference: typeof externalReference === "string"

          ? externalReference

          : existing?.mercadopago_external_reference || null,
        status: retainsExistingAccess ? "active" : "canceled",
        current_period_end: existingEnd,
        cancel_at_period_end: retainsExistingAccess,
        cancel_at: retainsExistingAccess ? existingEnd : null,
        canceled_at: existing?.canceled_at || new Date().toISOString(),
        mercadopago_preapproval_version: nextPreapprovalVersion(preapproval, existing),
      };

      persistedCancellation = await writeSubscriptionIfUnchanged(
        admin,
        owner,
        invoice.preapproval_id,
        values,
      );
      if (persistedCancellation) break;

      owner = await findUserForPreapproval(admin, invoice.preapproval_id, externalReference);
      if (!owner) throw new Error("Mercado Pago canceled invoice owner could not be revalidated.");
    }

    if (!persistedCancellation) {
      throw new Error("Could not safely record canceled Mercado Pago preapproval after concurrent updates.");
    }

    // The canceled state is now durable; release only the checkout lock tied
    // to this exact external reference so the user can safely start again.
    if (owner.parsed) {
      const { error: releaseError } = await admin.from("checkout_attempts")
        .delete()
        .eq("user_id", owner.userId)
        .eq("attempt_id", owner.parsed.attemptId);
      if (releaseError) throw releaseError;
    }
    return;
  }

  let persisted = false;
  for (let attempt = 0; attempt < 4; attempt += 1) {
    const existing = owner.existing;
    if (isOlderPreapprovalSnapshot(preapproval, existing)) {
      throw new Error("Mercado Pago preapproval version changed during invoice reconciliation; retry webhook delivery.");
    }
    const existingEnd = existing?.current_period_end || null;
    // Out-of-order duplicate invoices must never shorten a newer paid period.
    const safePeriodEnd = hasPaidCurrentPeriod(existingEnd)
      && Date.parse(existingEnd) > Date.parse(periodEnd)
        ? existingEnd
        : periodEnd;

    // The CAS may retry after a concurrent write. Revalidate the selected end
    // on every pass so an elapsed timestamp can never be written as active.
    if (Date.parse(safePeriodEnd) <= Date.now()) {
      // The invoice's paid interval has elapsed during a concurrent update.
      // Never grant access from it; persist a confirmed provider cancellation
      // through the same compare-and-swap guard before acknowledging delivery.
      if (!providerCanceled) return;
      const canceledValues = {
        user_id: owner.userId,
        payment_provider: "mercadopago",
        mercadopago_preapproval_id: invoice.preapproval_id,
        mercadopago_payer_id: preapproval.payer_id ? String(preapproval.payer_id) : null,
        mercadopago_external_reference: typeof externalReference === "string"

          ? externalReference

          : existing?.mercadopago_external_reference || null,
        status: "canceled",
        current_period_end: existingEnd,
        cancel_at_period_end: false,
        cancel_at: null,
        canceled_at: existing?.canceled_at || new Date().toISOString(),
        mercadopago_preapproval_version: nextPreapprovalVersion(preapproval, existing),
      };
      persisted = await writeSubscriptionIfUnchanged(admin, owner, invoice.preapproval_id, canceledValues);
      if (persisted) {
        if (owner.parsed) {
          const { error: releaseError } = await admin.from("checkout_attempts")
            .delete()
            .eq("user_id", owner.userId)
            .eq("attempt_id", owner.parsed.attemptId);
          if (releaseError) throw releaseError;
        }
        return;
      }
      owner = await findUserForPreapproval(admin, invoice.preapproval_id, externalReference);
      if (!owner) return;
      continue;
    }

    const cancellationRecorded = providerCanceled || Boolean(existing?.canceled_at) || existing?.status === "canceled";
    // A stale-but-otherwise-valid paid invoice cannot lift a newer pause.
    // Normally stale observations are retried above; retain the markers as a
    // defensive fallback for any concurrent version change.
    const values = {
      user_id: owner.userId,
      payment_provider: "mercadopago",
      mercadopago_preapproval_id: invoice.preapproval_id,
      mercadopago_payer_id: preapproval.payer_id ? String(preapproval.payer_id) : null,
      mercadopago_external_reference: typeof externalReference === "string"

        ? externalReference

        : existing?.mercadopago_external_reference || null,
      status: "active",
      current_period_end: safePeriodEnd,
      cancel_at_period_end: cancellationRecorded || providerPaused || providerCanceled,
      cancel_at: cancellationRecorded || providerPaused || providerCanceled ? safePeriodEnd : null,
      canceled_at: cancellationRecorded || providerCanceled
        ? existing?.canceled_at || new Date().toISOString()
        : null,
      mercadopago_preapproval_version: nextPreapprovalVersion(preapproval, existing),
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

  // The notification body's live_mode flag is not part of Mercado Pago's
  // signed manifest. Verify the configured access token against Mercado Libre's
  // account API instead, requiring the exact seller tagged as a test user.
  const sellerVerification = await verifyMercadoPagoTestCollector();
  if (sellerVerification !== "match") {
    console.warn("NOIR rejected Mercado Pago webhook because the configured test seller could not be verified.", {
      verification: sellerVerification,
    });
    return NextResponse.json(
      { error: sellerVerification === "unavailable"
        ? "No se pudo verificar la cuenta de prueba de Mercado Pago."
        : "La cuenta de Mercado Pago no coincide con el vendedor de prueba configurado." },
      { status: sellerVerification === "unavailable" ? 503 : 403 },
    );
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
