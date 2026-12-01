import { createClient } from "@/lib/supabase/server";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import {
  getMercadoPagoConfig,
  getSafeMercadoPagoCheckoutUrl,
  mercadoPagoRequest,
  verifyMercadoPagoTestCollector,
  MERCADOPAGO_MONTHLY_AMOUNT_COP,
  MERCADOPAGO_CURRENCY,
  parseNOIRExternalReference,
} from "@/lib/mercadopago";

export const runtime = "nodejs";

const BILLING_IN_PROGRESS = new Set([
  "active",
  "trialing",
  "past_due",
  "unpaid",
  "paused",
  "incomplete",
]);

function isBlockingSubscription(subscription: { status: string; current_period_end?: string | null; canceled_at?: string | null }): boolean {
  if (!BILLING_IN_PROGRESS.has(subscription.status)) return false;
  if (subscription.status === "active" && subscription.canceled_at) {
    if (typeof subscription.current_period_end !== "string") return false;
    const periodEnd = Date.parse(subscription.current_period_end);
    return !Number.isFinite(periodEnd) || periodEnd > Date.now();
  }
  return true;
}

function getAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key || key.startsWith("sb_publishable_")) return null;
  return createSupabaseClient(url, key, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

type PreapprovalCreation = {
  id?: string;
  version?: number;
  status?: string;
  collector_id?: number | string;
  init_point?: string;
  back_url?: string;
  external_reference?: string;
  payer_email?: string;
  auto_recurring?: {
    frequency?: number;
    frequency_type?: string;
    transaction_amount?: number | string;
    currency_id?: string;
  };
};

async function cancelUnexposedPreapproval(preapprovalId: string): Promise<boolean> {
  try {
    const canceled = await mercadoPagoRequest<{ status?: string }>(
      `/preapproval/${encodeURIComponent(preapprovalId)}`,
      { method: "PUT", body: JSON.stringify({ status: "canceled" }) },
    );
    return canceled.status === "canceled" || canceled.status === "cancelled";
  } catch (error) {
    console.error("NOIR could not cancel an unexposed Mercado Pago preapproval:", error);
    return false;
  }
}

async function reconcileAbandonedPreapprovalIfProviderCanceled(
  subscription: {
    status: string;
    payment_provider: string;
    mercadopago_preapproval_id: string | null;
    mercadopago_external_reference: string | null;
    mercadopago_preapproval_version: number | string | null;
    current_period_end: string | null;
    canceled_at: string | null;
    created_at: string;
  },
  userId: string,
  requireMinimumAge = true,
): Promise<boolean> {
  const config = getMercadoPagoConfig();
  const preapprovalId = subscription.mercadopago_preapproval_id;
  const createdAt = Date.parse(subscription.created_at);
  const abandonedForMs = 24 * 60 * 60 * 1000;

  if (
    !config
    || subscription.status !== "incomplete"
    || subscription.payment_provider !== "mercadopago"
    || !preapprovalId
    || !subscription.mercadopago_external_reference
    || !Number.isFinite(createdAt)
    || (requireMinimumAge && Date.now() - createdAt < abandonedForMs)
  ) {
    return false;
  }

  try {
    const current = await mercadoPagoRequest<{
      id?: string;
      collector_id?: number | string;
      external_reference?: string;
      status?: string;
      version?: number;
    }>(`/preapproval/${encodeURIComponent(preapprovalId)}`, { method: "GET" });

    if (
      (current.id && current.id !== preapprovalId)
      || String(current.collector_id || "") !== config.testCollectorId
      || current.external_reference !== subscription.mercadopago_external_reference
    ) {
      console.warn("NOIR did not reconcile a Mercado Pago preapproval with a mismatched seller or external reference.");
      return false;
    }

    // Only a canonical provider GET that already reports cancellation can
    // clear this incomplete row. Never cancel an authorized/pending buyer flow.
    const providerCanceled = current.status === "canceled" || current.status === "cancelled";
    if (!providerCanceled) return false;

    const incomingVersion = typeof current.version === "number"
      && Number.isSafeInteger(current.version)
      && current.version >= 0
        ? current.version
        : null;
    const storedVersion = subscription.mercadopago_preapproval_version === null
      ? null
      : Number(subscription.mercadopago_preapproval_version);
    if (
      storedVersion !== null
      && Number.isFinite(storedVersion)
      && incomingVersion !== null
      && incomingVersion < storedVersion
    ) {
      return false;
    }

    const adminKey = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    if (!adminKey || !supabaseUrl || adminKey.startsWith("sb_publishable_")) return false;

    const admin = createSupabaseClient(supabaseUrl, adminKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
    const periodEnd = subscription.current_period_end;
    const periodEndTime = typeof periodEnd === "string" ? Date.parse(periodEnd) : Number.NaN;
    if (typeof periodEnd === "string" && !Number.isFinite(periodEndTime)) return false;
    const retainsAccess = Number.isFinite(periodEndTime) && periodEndTime > Date.now();
    const canceledAt = subscription.canceled_at || new Date().toISOString();
    let updateQuery = admin.from("subscriptions")
      .update({
        // A canceled provider subscription with no known paid period is
        // still a reconciliation hold: a delayed approved invoice may arrive.
        // Keep the row blocking until the webhook records that period or a
        // terminal notification confirms no entitlement is due.
        status: retainsAccess ? "active" : "incomplete",
        current_period_end: periodEnd,
        cancel_at_period_end: retainsAccess,
        cancel_at: retainsAccess ? periodEnd : null,
        canceled_at: canceledAt,
        mercadopago_preapproval_version: incomingVersion === null
          ? storedVersion
          : storedVersion === null
            ? incomingVersion
            : Math.max(storedVersion, incomingVersion),
      })
      .eq("user_id", userId)
      .eq("payment_provider", "mercadopago")
      .eq("mercadopago_preapproval_id", preapprovalId)
      .eq("mercadopago_external_reference", subscription.mercadopago_external_reference)
      .eq("status", "incomplete");
    updateQuery = storedVersion === null
      ? updateQuery.is("mercadopago_preapproval_version", null)
      : updateQuery.eq("mercadopago_preapproval_version", storedVersion);
    updateQuery = periodEnd === null
      ? updateQuery.is("current_period_end", null)
      : updateQuery.eq("current_period_end", periodEnd);
    updateQuery = subscription.canceled_at === null
      ? updateQuery.is("canceled_at", null)
      : updateQuery.eq("canceled_at", subscription.canceled_at);
    const { data: updatedRows, error: updateError } = await updateQuery.select("user_id");
    if (updateError || !updatedRows?.length) throw updateError || new Error("Subscription changed during provider cancellation reconciliation.");

    const parsedReference = parseNOIRExternalReference(subscription.mercadopago_external_reference);
    if (parsedReference) {
      const { error: releaseError } = await admin.from("checkout_attempts")
        .delete()
        .eq("user_id", userId)
        .eq("attempt_id", parsedReference.attemptId);
      if (releaseError) throw releaseError;
    }
    return true;
  } catch (error) {
    console.error("NOIR Mercado Pago canceled preapproval reconciliation failed:", error);
    return false;
  }
}

async function getPremiumCatalogReadiness() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key || key.startsWith("sb_publishable_")) {
    return { configured: false, count: 0, error: null as unknown };
  }

  const admin = createSupabaseClient(url, key, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const { data, error } = await admin.rpc("count_checkout_eligible_premium_content");
  const parsedCount = Number(data);

  return {
    configured: true,
    count: Number.isFinite(parsedCount) ? Math.max(0, Math.trunc(parsedCount)) : 0,
    error,
  };
}

function getSiteOrigin(): string | null {
  const configured = process.env.NEXT_PUBLIC_SITE_URL;
  if (!configured) return null;
  try {
    const url = new URL(configured);
    if (url.protocol !== "https:" && process.env.NODE_ENV === "production") return null;
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    if (url.username || url.password) return null;
    return url.origin;
  } catch {
    return null;
  }
}

function hasExpectedAccountReturnUrl(value: unknown, origin: string | null): boolean {
  if (typeof value !== "string" || !origin) return false;
  try {
    const actual = new URL(value);
    const expected = new URL("/cuenta?provider=mercadopago", origin);
    return actual.origin === expected.origin
      && actual.pathname === expected.pathname
      && actual.search === expected.search
      && !actual.username
      && !actual.password
      && !actual.hash;
  } catch {
    return false;
  }
}

export async function GET() {
  const config = getMercadoPagoConfig();
  if (!config?.checkoutEnabled || !config.testPayerEmail) {
    return NextResponse.json({
      provider: "mercadopago",
      mode: "test",
      providerConfigured: false,
      catalogReady: false,
      ready: false,
      message: "Mercado Pago de prueba solo está disponible en un entorno de prueba aislado.",
    }, { headers: { "Cache-Control": "no-store" } });
  }
  const readiness = await getPremiumCatalogReadiness();
  if (!readiness.configured || readiness.error) {
    return NextResponse.json({ error: "No pudimos comprobar el catálogo Premium. Verifica las credenciales de servidor de Supabase en el entorno de pruebas." }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
  const catalogReady = readiness.configured && readiness.count > 0;
  const providerConfigured = Boolean(config?.checkoutEnabled && config.testPayerEmail);

  return NextResponse.json({
    provider: "mercadopago",
    mode: "test",
    providerConfigured,
    catalogReady,
    ready: providerConfigured && catalogReady,
    message: !providerConfigured
      ? "El proveedor de pagos de prueba todavía no está configurado."
      : !catalogReady
        ? "La membresía sigue cerrada hasta verificar contenido Premium y sus derechos comerciales."
        : "La configuración está presente; la identidad del vendedor se verifica al iniciar el checkout.",
  }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST() {
  try {
    const origin = getSiteOrigin();
    if (!origin) {
      return NextResponse.json({ error: "La URL pública de NOIR VAULT no es válida." }, { status: 503 });
    }

    const config = getMercadoPagoConfig();
    if (!config?.checkoutEnabled || !config.testPayerEmail) {
      return NextResponse.json({
        error: "Mercado Pago todavía no está habilitado para pruebas en NOIR VAULT.",
        code: "MERCADOPAGO_TEST_NOT_CONFIGURED",
      }, { status: 503 });
    }

    const supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return NextResponse.json({ error: "Debes iniciar sesión." }, { status: 401 });
    }
    if (!user.email) {
      return NextResponse.json({ error: "Tu cuenta necesita un correo electrónico verificado para continuar." }, { status: 422 });
    }

    const premiumReadiness = await getPremiumCatalogReadiness();
    if (!premiumReadiness.configured || premiumReadiness.error) {
      return NextResponse.json({ error: "No pudimos verificar que la biblioteca Premium esté lista." }, { status: 503 });
    }
    if (premiumReadiness.count === 0) {
      return NextResponse.json({
        error: "La membresía está cerrada temporalmente: todavía no hay títulos Premium con fuente y derechos comerciales verificados.",
        code: "PREMIUM_LIBRARY_NOT_READY",
      }, { status: 409 });
    }

    // Verify the token resolves to the configured test seller before creating
    // any provider-side preapproval. Keep an API outage distinct from a
    // confirmed identity mismatch so users can retry transient failures.
    const sellerVerification = await verifyMercadoPagoTestCollector();
    if (sellerVerification === "invalid_credentials") {
      return NextResponse.json({
        error: "El Access Token configurado fue rechazado por Mercado Pago. Revisa las credenciales de prueba en el entorno aislado.",
        code: "MERCADOPAGO_TEST_CREDENTIALS_REJECTED",
      }, { status: 503 });
    }
    if (sellerVerification === "unavailable") {
      return NextResponse.json({
        error: "No pudimos verificar el vendedor de Mercado Pago. Inténtalo de nuevo en unos minutos.",
        code: "MERCADOPAGO_IDENTITY_SERVICE_UNAVAILABLE",
      }, { status: 503 });
    }
    if (sellerVerification === "mismatch") {
      return NextResponse.json({
        error: "Las credenciales de Mercado Pago no corresponden al vendedor de prueba configurado.",
        code: "MERCADOPAGO_TEST_SELLER_MISMATCH",
      }, { status: 503 });
    }

    const admin = getAdminClient();
    if (!admin) {
      return NextResponse.json({
        error: "El almacenamiento seguro de intentos de pago no está configurado. No iniciaremos un cobro.",
        code: "CHECKOUT_LEDGER_UNAVAILABLE",
      }, { status: 503 });
    }

    const { data: existingSubscriptions, error: subscriptionError } = await supabase
      .from("subscriptions")
      .select("status,current_period_end,canceled_at,payment_provider,mercadopago_preapproval_id,mercadopago_external_reference,mercadopago_preapproval_version,created_at")
      .eq("user_id", user.id)
      .in("status", ["active", "trialing", "past_due", "unpaid", "paused", "incomplete"])
      .order("created_at", { ascending: false });

    if (subscriptionError) {
      console.error("NOIR subscription lookup error:", subscriptionError);
      return NextResponse.json({ error: "No pudimos verificar tu suscripción. Inténtalo de nuevo." }, { status: 503 });
    }

    // Keep one refreshed view of the account's subscriptions throughout
    // reconciliation. The first query may contain a stale "incomplete" row
    // that the cleanup below has just changed to "canceled"; using that old
    // snapshot later would incorrectly block a fresh checkout.
    let accountSubscriptions = existingSubscriptions || [];
    const staleIncomplete = accountSubscriptions.find((item) =>
      item.status === "incomplete"
      && item.payment_provider === "mercadopago"
      && item.mercadopago_preapproval_id
      && Date.now() - Date.parse(item.created_at) >= 24 * 60 * 60 * 1000
    );
    let hasBlockingSubscription = accountSubscriptions.some((item) =>
      isBlockingSubscription(item)
      && !(item.status === "incomplete"
        && item.payment_provider === "mercadopago"
        && Boolean(item.mercadopago_preapproval_id))
    );

    if (staleIncomplete && await reconcileAbandonedPreapprovalIfProviderCanceled(staleIncomplete, user.id)) {
      const { data: refreshedSubscriptions, error: refreshError } = await supabase
        .from("subscriptions")
        .select("status,current_period_end,canceled_at,payment_provider,mercadopago_preapproval_id,mercadopago_external_reference,mercadopago_preapproval_version,created_at")
        .eq("user_id", user.id)
        .in("status", ["active", "trialing", "past_due", "unpaid", "paused", "incomplete"])
        .order("created_at", { ascending: false });
      if (refreshError) {
        console.error("NOIR subscription refresh after Mercado Pago cleanup failed:", refreshError);
        return NextResponse.json({ error: "No pudimos verificar tu suscripción. Inténtalo de nuevo." }, { status: 503 });
      }
      accountSubscriptions = refreshedSubscriptions || [];
      hasBlockingSubscription = accountSubscriptions.some((item) =>
        isBlockingSubscription(item)
        && !(item.status === "incomplete"
          && item.payment_provider === "mercadopago"
          && Boolean(item.mercadopago_preapproval_id))
      );
    }

    if (hasBlockingSubscription) {
      return NextResponse.json({
        error: "Ya existe una suscripción activa o pendiente en tu cuenta. Revísala desde Mi cuenta antes de iniciar otra.",
        code: "SUBSCRIPTION_ALREADY_EXISTS",
      }, { status: 409 });
    }

    // Recover only this account's durable provider attempts. Mercado Pago's
    // payer-email search is shared by every NOIR user on the test buyer and
    // cannot safely identify ownership without scanning unrelated history.
    const { data: providerAttempts, error: providerAttemptsError } = await admin
      .from("mercadopago_checkout_attempts")
      .select("attempt_id,external_reference,preapproval_id,status")
      .eq("user_id", user.id)
      .in("status", ["creating", "pending", "authorized", "paused"])
      .order("created_at", { ascending: false })
      .limit(2);
    if (providerAttemptsError) {
      console.error("NOIR account-scoped Mercado Pago attempt lookup failed:", providerAttemptsError);
      return NextResponse.json({ error: "No pudimos verificar tus intentos de pago anteriores." }, { status: 503 });
    }
    if ((providerAttempts || []).length > 1) {
      return NextResponse.json({
        error: "Hay varios intentos de Mercado Pago pendientes de reconciliar en esta cuenta. No iniciaremos otro cobro.",
        code: "MERCADOPAGO_PREAPPROVAL_RECONCILIATION_REQUIRED",
      }, { status: 409 });
    }

    const providerAttempt = providerAttempts?.[0] || null;
    if (providerAttempt) {
      const parsedAttempt = parseNOIRExternalReference(providerAttempt.external_reference);
      if (
        !parsedAttempt
        || parsedAttempt.userId !== user.id
        || parsedAttempt.attemptId !== providerAttempt.attempt_id
      ) {
        return NextResponse.json({
          error: "El intento de pago guardado no coincide con esta cuenta. Se requiere reconciliación.",
          code: "MERCADOPAGO_PREAPPROVAL_RECONCILIATION_REQUIRED",
        }, { status: 409 });
      }

      const { data: matchingLocalRow, error: matchingLocalRowError } = await admin
        .from("subscriptions")
        .select("user_id,status,mercadopago_preapproval_id,mercadopago_external_reference")
        .eq("user_id", user.id)
        .eq("mercadopago_external_reference", providerAttempt.external_reference)
        .maybeSingle();
      if (matchingLocalRowError) {
        console.error("NOIR account-scoped subscription reconciliation lookup failed:", matchingLocalRowError);
        return NextResponse.json({ error: "No pudimos verificar la suscripción vinculada a este intento." }, { status: 503 });
      }

      const recoveryPreapprovalId = providerAttempt.preapproval_id
        || matchingLocalRow?.mercadopago_preapproval_id
        || null;
      if (!recoveryPreapprovalId) {
        // A provider webhook may have saved the preapproval while the checkout
        // response was lost. Without a canonical provider ID, never create again.
        return NextResponse.json({
          error: "El proveedor recibió este intento y NOIR aún está reconciliando su identificador. No crearemos un segundo cobro.",
          code: "MERCADOPAGO_PREAPPROVAL_RECONCILIATION_REQUIRED",
        }, { status: 409 });
      }

      const currentAttemptPreapproval = await mercadoPagoRequest<PreapprovalCreation>(
        `/preapproval/${encodeURIComponent(recoveryPreapprovalId)}`,
        { method: "GET" },
      );
      if (
        currentAttemptPreapproval.id !== recoveryPreapprovalId
        || String(currentAttemptPreapproval.collector_id || "") !== config.testCollectorId
        || currentAttemptPreapproval.external_reference !== providerAttempt.external_reference
      ) {
        return NextResponse.json({
          error: "No pudimos verificar el intento guardado con Mercado Pago. No iniciaremos otro cobro.",
          code: "MERCADOPAGO_PREAPPROVAL_RECONCILIATION_REQUIRED",
        }, { status: 409 });
      }

      if (providerAttempt.preapproval_id !== recoveryPreapprovalId) {
        const { error: linkRecoveredIdError } = await admin
          .from("mercadopago_checkout_attempts")
          .update({
            preapproval_id: recoveryPreapprovalId,
            updated_at: new Date().toISOString(),
          })
          .eq("user_id", user.id)
          .eq("attempt_id", providerAttempt.attempt_id)
          .eq("external_reference", providerAttempt.external_reference);
        if (linkRecoveredIdError) {
          console.error("NOIR could not attach the webhook-recovered preapproval ID to its ledger:", linkRecoveredIdError);
          return NextResponse.json({ error: "No pudimos registrar el identificador recuperado del proveedor." }, { status: 503 });
        }
      }

      if (currentAttemptPreapproval.status === "canceled" || currentAttemptPreapproval.status === "cancelled") {
        const { error: canceledLedgerError } = await admin
          .from("mercadopago_checkout_attempts")
          .update({ status: "canceled", updated_at: new Date().toISOString() })
          .eq("user_id", user.id)
          .eq("attempt_id", providerAttempt.attempt_id)
          .eq("preapproval_id", recoveryPreapprovalId);
        if (canceledLedgerError) {
          console.error("NOIR could not mark a canceled Mercado Pago attempt:", canceledLedgerError);
          return NextResponse.json({ error: "No pudimos registrar la cancelación del intento anterior." }, { status: 503 });
        }
        const { error: releaseCanceledLockError } = await supabase
          .from("checkout_attempts")
          .delete()
          .eq("user_id", user.id)
          .eq("attempt_id", providerAttempt.attempt_id);
        if (releaseCanceledLockError) {
          console.error("NOIR could not release the lock for a provider-confirmed canceled attempt:", releaseCanceledLockError);
          return NextResponse.json({ error: "La cancelación está confirmada, pero no pudimos liberar el intento anterior." }, { status: 503 });
        }
      } else {
        if (matchingLocalRow?.status === "canceled") {
          return NextResponse.json({
            error: "La suscripción local figura cancelada, pero Mercado Pago todavía la mantiene activa. Se requiere reconciliación antes de otro cobro.",
            code: "MERCADOPAGO_PREAPPROVAL_RECONCILIATION_REQUIRED",
          }, { status: 409 });
        }

        if (!matchingLocalRow) {
          // Restore the durable non-entitled subscription row from the exact
          // provider object. The existing recovery block below re-reads it and
          // validates the full checkout URL, recurrence, amount and return URL.
          const { error: persistAttemptError } = await admin.from("subscriptions").insert({
            user_id: user.id,
            payment_provider: "mercadopago",
            mercadopago_preapproval_id: currentAttemptPreapproval.id,
            mercadopago_external_reference: currentAttemptPreapproval.external_reference,
            status: "incomplete",
            current_period_end: null,
            cancel_at_period_end: false,
            mercadopago_preapproval_version: typeof currentAttemptPreapproval.version === "number"
              && Number.isSafeInteger(currentAttemptPreapproval.version)
              ? currentAttemptPreapproval.version
              : null,
          });
          if (persistAttemptError && persistAttemptError.code !== "23505") {
            console.error("NOIR could not restore a pending Mercado Pago subscription from its account ledger:", persistAttemptError);
            return NextResponse.json({ error: "No pudimos recuperar tu suscripción pendiente." }, { status: 503 });
          }
          if (persistAttemptError?.code === "23505") {
            const { data: existingAttemptRow, error: existingAttemptError } = await admin.from("subscriptions")
              .select("user_id,mercadopago_external_reference")
              .eq("mercadopago_preapproval_id", currentAttemptPreapproval.id)
              .maybeSingle();
            if (
              existingAttemptError
              || existingAttemptRow?.user_id !== user.id
              || existingAttemptRow?.mercadopago_external_reference !== providerAttempt.external_reference
            ) {
              return NextResponse.json({
                error: "La suscripción recuperada está vinculada a otra cuenta o intento.",
                code: "MERCADOPAGO_PREAPPROVAL_RECONCILIATION_REQUIRED",
              }, { status: 409 });
            }
          }
        }
      }
    }

    // Use an exact-count query rather than the recent-subscription window:
    // duplicate pending preapprovals can exist behind many newer terminal rows.
    const { data: localPendingRows, count: localPendingCount, error: localPendingError } = await supabase
      .from("subscriptions")
      .select("status,current_period_end,canceled_at,payment_provider,mercadopago_preapproval_id,mercadopago_external_reference,mercadopago_preapproval_version,created_at", { count: "exact" })
      .eq("user_id", user.id)
      .eq("status", "incomplete")
      .eq("payment_provider", "mercadopago")
      .not("mercadopago_preapproval_id", "is", null)
      .order("created_at", { ascending: false })
      .limit(2);
    if (localPendingError) {
      console.error("NOIR pending Mercado Pago subscription count failed:", localPendingError);
      return NextResponse.json({ error: "No pudimos verificar las suscripciones pendientes. Inténtalo de nuevo." }, { status: 503 });
    }
    if ((localPendingCount || 0) > 1) {
      return NextResponse.json({
        error: "Hay más de una suscripción pendiente de Mercado Pago en esta cuenta. Se requiere reconciliación antes de abrir otro enlace de pago.",
        code: "MERCADOPAGO_PREAPPROVAL_RECONCILIATION_REQUIRED",
      }, { status: 409 });
    }

    // Prefer the exact preapproval already stored for this account. Provider
    // search is eventually consistent, so relying on search alone can leave a
    // buyer unable to resume a pending checkout after a lost HTTP response.
    const storedPending = localPendingRows?.[0] || null;
    if (storedPending?.mercadopago_preapproval_id) {
      const storedReference = storedPending.mercadopago_external_reference;
      const parsedStoredReference = parseNOIRExternalReference(storedReference);
      if (!parsedStoredReference || parsedStoredReference.userId !== user.id) {
        return NextResponse.json({
          error: "La suscripción pendiente no coincide con esta cuenta. No iniciaremos otro cobro.",
          code: "MERCADOPAGO_PREAPPROVAL_RECONCILIATION_REQUIRED",
        }, { status: 409 });
      }

      const currentStoredPreapproval = await mercadoPagoRequest<PreapprovalCreation>(
        `/preapproval/${encodeURIComponent(storedPending.mercadopago_preapproval_id)}`,
        { method: "GET" },
      );
      if (
        currentStoredPreapproval.id !== storedPending.mercadopago_preapproval_id
        || String(currentStoredPreapproval.collector_id || "") !== config.testCollectorId
        || currentStoredPreapproval.external_reference !== storedReference
      ) {
        return NextResponse.json({
          error: "No pudimos verificar la suscripción pendiente con Mercado Pago. No iniciaremos otro cobro.",
          code: "MERCADOPAGO_PREAPPROVAL_RECONCILIATION_REQUIRED",
        }, { status: 409 });
      }

      if (currentStoredPreapproval.status === "pending") {
        const firstCheckoutUrl = getSafeMercadoPagoCheckoutUrl(currentStoredPreapproval.init_point);
        const recurringIsValid = currentStoredPreapproval.auto_recurring?.frequency === 1
          && currentStoredPreapproval.auto_recurring?.frequency_type === "months"
          && Number(currentStoredPreapproval.auto_recurring?.transaction_amount) === MERCADOPAGO_MONTHLY_AMOUNT_COP
          && currentStoredPreapproval.auto_recurring?.currency_id === MERCADOPAGO_CURRENCY
          && hasExpectedAccountReturnUrl(currentStoredPreapproval.back_url, origin);
        if (!firstCheckoutUrl || !recurringIsValid) {
          return NextResponse.json({
            error: "La suscripción pendiente no cumple las condiciones de prueba esperadas. No iniciaremos otro cobro.",
            code: "MERCADOPAGO_PREAPPROVAL_RECONCILIATION_REQUIRED",
          }, { status: 409 });
        }

        // Re-read immediately before returning so a payment completed in
        // another tab cannot receive a stale pending checkout URL.
        const latestStoredPreapproval = await mercadoPagoRequest<PreapprovalCreation>(
          `/preapproval/${encodeURIComponent(storedPending.mercadopago_preapproval_id)}`,
          { method: "GET" },
        );
        const latestCheckoutUrl = getSafeMercadoPagoCheckoutUrl(latestStoredPreapproval.init_point);
        if (
          latestStoredPreapproval.id !== storedPending.mercadopago_preapproval_id
          || latestStoredPreapproval.status !== "pending"
          || latestStoredPreapproval.external_reference !== storedReference
          || String(latestStoredPreapproval.collector_id || "") !== config.testCollectorId
          || latestStoredPreapproval.auto_recurring?.frequency !== 1
          || latestStoredPreapproval.auto_recurring?.frequency_type !== "months"
          || Number(latestStoredPreapproval.auto_recurring?.transaction_amount) !== MERCADOPAGO_MONTHLY_AMOUNT_COP
          || latestStoredPreapproval.auto_recurring?.currency_id !== MERCADOPAGO_CURRENCY
          || !hasExpectedAccountReturnUrl(latestStoredPreapproval.back_url, origin)
          || !latestCheckoutUrl
        ) {
          return NextResponse.json({
            error: "La suscripción cambió de estado y no se puede reanudar. Actualiza la página antes de continuar.",
            code: "MERCADOPAGO_PREAPPROVAL_RECONCILIATION_REQUIRED",
          }, { status: 409 });
        }
        const { data: resumedLock, error: resumedLockError } = await supabase.rpc(
          "acquire_checkout_attempt_for_id",
          { p_attempt_id: parsedStoredReference.attemptId },
        );
        if (resumedLockError || resumedLock !== true) {
          return NextResponse.json({
            error: resumedLockError
              ? "No pudimos verificar el bloqueo compartido de pago. Inténtalo de nuevo."
              : "Hay otro intento de pago abierto para esta cuenta. Termínalo antes de reanudar Mercado Pago.",
            code: resumedLockError ? "CHECKOUT_LOCK_UNAVAILABLE" : "CHECKOUT_IN_PROGRESS",
          }, { status: resumedLockError ? 503 : 409 });
        }
        return NextResponse.json({
          url: latestCheckoutUrl,
          provider: "mercadopago",
          mode: "test",
          recovered: true,
        });
      }

      // A confirmed cancellation is safe to replace. All other provider
      // states are treated as an existing subscription until the webhook
      // synchronizes them; never create a second preapproval in that window.
      if (currentStoredPreapproval.status !== "canceled" && currentStoredPreapproval.status !== "cancelled") {
        return NextResponse.json({
          error: "La suscripción ya fue enviada al proveedor y está pendiente de sincronización. No iniciaremos otro cobro.",
          code: "SUBSCRIPTION_ALREADY_EXISTS",
        }, { status: 409 });
      }

      // Reconcile a cancellation already confirmed by the provider immediately,
      // rather than waiting for a possibly delayed webhook. Preserve a still-
      // paid period and release only this preapproval's matching checkout lock.
      if (!await reconcileAbandonedPreapprovalIfProviderCanceled(storedPending, user.id, false)) {
        return NextResponse.json({
          error: "Mercado Pago confirmó la cancelación, pero NOIR VAULT todavía no pudo sincronizarla de forma segura. Inténtalo de nuevo.",
          code: "MERCADOPAGO_PREAPPROVAL_RECONCILIATION_REQUIRED",
        }, { status: 503 });
      }
      const { data: refreshedSubscriptions, error: refreshError } = await supabase
        .from("subscriptions")
        .select("status,current_period_end,canceled_at,payment_provider,mercadopago_preapproval_id,mercadopago_external_reference,mercadopago_preapproval_version,created_at")
        .eq("user_id", user.id)
        .in("status", ["active", "trialing", "past_due", "unpaid", "paused", "incomplete"])
        .order("created_at", { ascending: false });
      if (refreshError) {
        console.error("NOIR subscription refresh after confirmed Mercado Pago cancellation failed:", refreshError);
        return NextResponse.json({ error: "No pudimos verificar tu suscripción después de la cancelación." }, { status: 503 });
      }
      accountSubscriptions = refreshedSubscriptions || [];
      if (accountSubscriptions.some((item) =>
        isBlockingSubscription(item)
        && !(item.status === "incomplete"
          && item.payment_provider === "mercadopago"
          && Boolean(item.mercadopago_preapproval_id))
      )) {
        return NextResponse.json({
          error: "La cancelación quedó sincronizada, pero todavía conservas un periodo Premium pagado. Podrás iniciar otra suscripción cuando termine.",
          code: "SUBSCRIPTION_ALREADY_EXISTS",
        }, { status: 409 });
      }
    }

    // A locally stored incomplete Mercado Pago attempt may be resumed
    // only when the provider search returned its matching pending object.
    // If it was not found, keep the account blocked rather than creating a
    // second subscription against an unverified local record.
    const unresolvedLocalPreapproval = accountSubscriptions.some((item) =>
      item.status === "incomplete"
      && item.payment_provider === "mercadopago"
      && Boolean(item.mercadopago_preapproval_id)
    );
    if (unresolvedLocalPreapproval) {
      return NextResponse.json({
        error: "Hay una suscripción pendiente que no pudimos reconciliar con Mercado Pago. No iniciaremos otro cobro.",
        code: "MERCADOPAGO_PREAPPROVAL_RECONCILIATION_REQUIRED",
      }, { status: 409 });
    }

    const { data: lockAttemptId, error: lockError } = await supabase.rpc("acquire_checkout_attempt");
    if (lockError) {
      console.error("NOIR Mercado Pago checkout lock error:", lockError);
      return NextResponse.json({ error: "No pudimos proteger el inicio del pago. Inténtalo de nuevo." }, { status: 503 });
    }
    if (typeof lockAttemptId !== "string" || !lockAttemptId) {
      return NextResponse.json({
        error: "Ya hay un intento de pago abierto para tu cuenta. Termina ese proceso o espera a que expire.",
        code: "CHECKOUT_IN_PROGRESS",
      }, { status: 409 });
    }

    // A prior webhook can persist a subscription immediately before releasing
    // its checkout lock. Recheck billing after acquiring this lock so a new
    // attempt cannot slip through that hand-off window.
    const { data: lockedSubscriptions, error: lockedSubscriptionError } = await supabase
      .from("subscriptions")
      .select("status,current_period_end,canceled_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(25);

    if (lockedSubscriptionError || (lockedSubscriptions || []).some((item) =>
      isBlockingSubscription(item)
    )) {
      const { error: releaseError } = await supabase
        .from("checkout_attempts")
        .delete()
        .eq("user_id", user.id)
        .eq("attempt_id", lockAttemptId);
      if (releaseError) {
        console.error("NOIR Mercado Pago lock release after billing recheck failed:", releaseError);
      }
      if (lockedSubscriptionError) {
        console.error("NOIR Mercado Pago post-lock subscription lookup failed:", lockedSubscriptionError);
        return NextResponse.json({ error: "No pudimos verificar tu suscripción. Inténtalo de nuevo." }, { status: 503 });
      }
      return NextResponse.json({
        error: "Ya existe una suscripción activa o pendiente en tu cuenta. Revísala desde Mi cuenta antes de iniciar otra.",
        code: "SUBSCRIPTION_ALREADY_EXISTS",
      }, { status: 409 });
    }

    const externalReference = `noir-vault:${user.id}:${lockAttemptId}`;

    const { error: ledgerInsertError } = await admin.from("mercadopago_checkout_attempts").insert({
      user_id: user.id,
      attempt_id: lockAttemptId,
      external_reference: externalReference,
      status: "creating",
    });
    if (ledgerInsertError) {
      console.error("NOIR Mercado Pago durable attempt reservation failed:", ledgerInsertError);
      const { error: releaseError } = await supabase.from("checkout_attempts")
        .delete()
        .eq("user_id", user.id)
        .eq("attempt_id", lockAttemptId);
      if (releaseError) console.error("NOIR Mercado Pago lock release after ledger failure failed:", releaseError);
      return NextResponse.json({ error: "No pudimos guardar de forma segura este intento de pago." }, { status: 503 });
    }

    try {
      const preapproval = await mercadoPagoRequest<PreapprovalCreation>(
        "/preapproval",
        {
          method: "POST",
          body: JSON.stringify({
            reason: "NOIR PREMIUM - Membresía mensual",
            external_reference: externalReference,
            payer_email: config.testPayerEmail,
            auto_recurring: {
              frequency: 1,
              frequency_type: "months",
              transaction_amount: MERCADOPAGO_MONTHLY_AMOUNT_COP,
              currency_id: MERCADOPAGO_CURRENCY,
            },
            back_url: new URL("/cuenta?provider=mercadopago", origin).toString(),
            status: "pending",
          }),
        },
        lockAttemptId,
      );

      // Persist the exact provider ID immediately. If a later database write
      // fails, this account can recover by GET /preapproval/{id} without scanning
      // the shared test payer's unrelated history.
      if (!preapproval.id) {
        throw new Error("Mercado Pago did not return a subscription ID.");
      }
      const { data: linkedAttempt, error: linkAttemptError } = await admin
        .from("mercadopago_checkout_attempts")
        .update({
          preapproval_id: preapproval.id,
          status: preapproval.status === "pending" ? "pending" : "creating",
          updated_at: new Date().toISOString(),
        })
        .eq("user_id", user.id)
        .eq("attempt_id", lockAttemptId)
        .eq("external_reference", externalReference)
        .select("attempt_id")
        .maybeSingle();
      if (linkAttemptError || !linkedAttempt) {
        console.error("NOIR Mercado Pago provider ID could not be linked to its durable attempt:", linkAttemptError);
        throw new Error("Could not bind the Mercado Pago preapproval to its account-scoped checkout attempt.");
      }

      const sellerMatches = String(preapproval.collector_id || "") === config.testCollectorId;
      const externalReferenceMatches = preapproval.external_reference === externalReference;
      const termsMatch = preapproval.status === "pending"
        && preapproval.auto_recurring?.frequency === 1
        && preapproval.auto_recurring?.frequency_type === "months"
        && Number(preapproval.auto_recurring?.transaction_amount) === MERCADOPAGO_MONTHLY_AMOUNT_COP
        && preapproval.auto_recurring?.currency_id === MERCADOPAGO_CURRENCY;
      const checkoutUrl = getSafeMercadoPagoCheckoutUrl(preapproval.init_point);

      const returnUrlMatches = hasExpectedAccountReturnUrl(preapproval.back_url, origin);
      if (!sellerMatches || !externalReferenceMatches || !termsMatch || !checkoutUrl || !returnUrlMatches) {
        const canceled = await cancelUnexposedPreapproval(preapproval.id);
        if (canceled) {
          const { error: canceledLedgerError } = await admin.from("mercadopago_checkout_attempts")
            .update({ status: "failed", updated_at: new Date().toISOString() })
            .eq("user_id", user.id)
            .eq("attempt_id", lockAttemptId)
            .eq("preapproval_id", preapproval.id);
          if (canceledLedgerError) {
            throw new Error("The provider canceled the invalid preapproval, but the durable ledger could not be updated.");
          }
          throw Object.assign(
            new Error("Mercado Pago seller, external reference, return URL, pending status, amount, currency, or checkout URL did not match the required configuration."),
            { status: 400 },
          );
        }
        // A pending provider-side object may still exist, so retain the lock
        // until its normal TTL expires rather than risk opening a duplicate.
        throw new Error("Mercado Pago could not verify or safely cancel the pending test subscription.");
      }

      // Persist a pending, non-entitled record. Premium access is only granted
      // later by the signed webhook after Mercado Pago reports an approved invoice.
      {
        // Insert without upsert: the signed provider webhook can arrive
        // between preapproval creation and this write. If it has already
        // created or activated the row, an upsert would reset that state to
        // incomplete and erase a paid period.
        const { error: persistError } = await admin.from("subscriptions").insert({
          user_id: user.id,
          payment_provider: "mercadopago",
          mercadopago_preapproval_id: preapproval.id,
          mercadopago_external_reference: externalReference,
          status: "incomplete",
          current_period_end: null,
          cancel_at_period_end: false,
          mercadopago_preapproval_version: typeof preapproval.version === "number" && Number.isSafeInteger(preapproval.version)
            ? preapproval.version
            : null,
        });
        if (persistError?.code === "23505") {
          // A webhook may have inserted the same preapproval first. Verify
          // ownership and reference, then preserve its newer provider state.
          const { data: existing, error: existingError } = await admin.from("subscriptions")
            .select("user_id,mercadopago_external_reference,status")
            .eq("mercadopago_preapproval_id", preapproval.id)
            .maybeSingle();
          if (existingError) {
            throw new Error("Could not verify the owner and external reference of the existing Mercado Pago subscription.");
          }
          if (
            existing?.user_id !== user.id
            || existing?.mercadopago_external_reference !== externalReference
            || existing?.status !== "incomplete"
          ) {
            throw new Error("The existing Mercado Pago subscription is bound to a different owner or checkout attempt.");
          }
          console.info("NOIR Mercado Pago subscription was already persisted by its webhook; newer state preserved.");
        } else if (persistError) {
          // Never expose a payable checkout URL without a durable local binding.
          // Keep the reservation so a retry can reconcile the provider object.
          console.error("NOIR Mercado Pago pending subscription could not be persisted:", persistError);
          throw new Error("Could not persist the pending Mercado Pago subscription.");
        }
      }

      return NextResponse.json({ url: checkoutUrl, provider: "mercadopago", mode: "test" });
    } catch (error) {
      const statusCode = (error as { status?: number })?.status;
      if (typeof statusCode === "number" && statusCode >= 400 && statusCode < 500 && statusCode !== 429) {
        const { error: releaseError } = await supabase
          .from("checkout_attempts")
          .delete()
          .eq("user_id", user.id)
          .eq("attempt_id", lockAttemptId);
        if (releaseError) console.error("NOIR Mercado Pago checkout lock release error:", releaseError);
      }
      throw error;
    }
  } catch (error) {
    console.error("NOIR Mercado Pago checkout error:", error);
    return NextResponse.json({
      error: "No se pudo iniciar el checkout de prueba. Comprueba la configuración de Mercado Pago o inténtalo más tarde.",
    }, { status: 502 });
  }
}
