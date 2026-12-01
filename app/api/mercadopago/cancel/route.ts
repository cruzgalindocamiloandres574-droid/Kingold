import { createClient } from "@/lib/supabase/server";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { getMercadoPagoConfig, mercadoPagoRequest, parseNOIRExternalReference, verifyMercadoPagoTestCollector } from "@/lib/mercadopago";

export const runtime = "nodejs";

type PreapprovalUpdate = {
  id?: string;
  collector_id?: number | string;
  status?: string;
  version?: number;
};

function getSafeSiteOrigin(): string | null {
  const configured = process.env.NEXT_PUBLIC_SITE_URL;
  if (!configured) return null;
  try {
    const url = new URL(configured);
    if (url.username || url.password) return null;
    if (process.env.NODE_ENV === "production" && url.protocol !== "https:") return null;
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    return url.origin;
  } catch {
    return null;
  }
}

export async function POST(request: Request) {
  try {
    const siteOrigin = getSafeSiteOrigin();
    if (!siteOrigin) return NextResponse.json({ error: "La URL pública de NOIR VAULT no está configurada correctamente." }, { status: 503 });

    const supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) return NextResponse.json({ error: "Debes iniciar sesión." }, { status: 401 });

    const formData = await request.formData();
    const subscriptionId = String(formData.get("subscription_id") || "").trim();
    if (!subscriptionId) {
      return NextResponse.json({ error: "La solicitud no identifica la suscripción que deseas cancelar." }, { status: 400 });
    }

    const { data: subscription, error: lookupError } = await supabase.from("subscriptions")
      .select("id,mercadopago_preapproval_id,mercadopago_external_reference,current_period_end,status,cancel_at_period_end,canceled_at")
      .eq("id", subscriptionId)
      .eq("user_id", user.id)
      .eq("payment_provider", "mercadopago")
      .not("mercadopago_preapproval_id", "is", null)
      .maybeSingle();

    if (lookupError) {
      console.error("NOIR Mercado Pago cancellation lookup failed:", lookupError);
      return NextResponse.json({ error: "No pudimos consultar tu suscripción." }, { status: 503 });
    }
    if (!subscription?.mercadopago_preapproval_id) {
      return NextResponse.json({ error: "No encontramos una suscripción de Mercado Pago para tu cuenta." }, { status: 404 });
    }
    const adminKey = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    if (!adminKey || !supabaseUrl || adminKey.startsWith("sb_publishable_")) {
      return NextResponse.json({ error: "La gestión de facturación no está configurada en el servidor." }, { status: 503 });
    }
    const admin = createSupabaseClient(supabaseUrl, adminKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    if (subscription.canceled_at || subscription.status === "canceled") {
      const parsedReference = parseNOIRExternalReference(subscription.mercadopago_external_reference);
      if (parsedReference) {
        const { error: releaseError } = await admin.from("checkout_attempts")
          .delete()
          .eq("user_id", user.id)
          .eq("attempt_id", parsedReference.attemptId);
        if (releaseError) {
          console.error("NOIR Mercado Pago retry checkout lock cleanup failed:", releaseError);
          return NextResponse.json({ error: "La suscripción ya está cancelada, pero no pudimos liberar el intento de pago. Vuelve a intentarlo." }, { status: 503 });
        }
      }
      return NextResponse.redirect(new URL("/cuenta?subscription=cancelled", siteOrigin), 303);
    }

    // A previously confirmed cancellation only needs local lock cleanup.
    // Keep provider/seller verification immediately before any provider call.
    const config = getMercadoPagoConfig();
    if (!config) {
      return NextResponse.json({ error: "La gestión de Mercado Pago solo está disponible en el entorno de pruebas configurado." }, { status: 503 });
    }
    const sellerVerification = await verifyMercadoPagoTestCollector();
    if (sellerVerification !== "match") {
      const unavailable = sellerVerification === "unavailable";
      return NextResponse.json(
        { error: unavailable ? "No pudimos verificar la cuenta vendedora de prueba. Inténtalo más tarde." : "La cuenta vendedora configurada no es la cuenta de prueba autorizada." },
        { status: unavailable ? 503 : 403 },
      );
    }

    let currentPreapproval = await mercadoPagoRequest<PreapprovalUpdate>(
      `/preapproval/${encodeURIComponent(subscription.mercadopago_preapproval_id)}`,
      { method: "GET" },
    );
    if (String(currentPreapproval.collector_id || "") !== config.testCollectorId) {
      return NextResponse.json({ error: "La suscripción no pertenece a la cuenta vendedora de prueba configurada." }, { status: 403 });
    }
    const providerAlreadyCanceled = currentPreapproval.status === "canceled" || currentPreapproval.status === "cancelled";
    if (!providerAlreadyCanceled) {
      const updated = await mercadoPagoRequest<PreapprovalUpdate>(
        `/preapproval/${encodeURIComponent(subscription.mercadopago_preapproval_id)}`,
        { method: "PUT", body: JSON.stringify({ status: "canceled" }) },
      );
      if (updated.status !== "canceled" && updated.status !== "cancelled") {
        return NextResponse.json({ error: "Mercado Pago no confirmó la cancelación." }, { status: 502 });
      }
      if (
        typeof updated.version === "number"
        && Number.isSafeInteger(updated.version)
        && updated.version >= 0
      ) {
        currentPreapproval.version = updated.version;
      } else {
        // Some cancellation responses omit version. Re-read the canonical
        // provider object instead of reusing the pre-cancellation GET version.
        const refreshed = await mercadoPagoRequest<PreapprovalUpdate>(
          `/preapproval/${encodeURIComponent(subscription.mercadopago_preapproval_id)}`,
          { method: "GET" },
        );
        if (
          (refreshed.id && refreshed.id !== subscription.mercadopago_preapproval_id)
          || String(refreshed.collector_id || "") !== config.testCollectorId
          || (refreshed.status !== "canceled" && refreshed.status !== "cancelled")
        ) {
          return NextResponse.json({ error: "Mercado Pago confirmó la solicitud, pero no pudimos verificar el estado actual de la cancelación. Vuelve a intentarlo." }, { status: 503 });
        }
        currentPreapproval = refreshed;
      }
    }

    // The renewal webhook may have committed a newer paid period while the
    // provider request was in flight. Re-read and use compare-and-swap so this
    // cancellation never replaces that newer period with a stale one.
    let synchronized = false;
    for (let attempt = 0; attempt < 4; attempt += 1) {
      const { data: latest, error: latestError } = await admin.from("subscriptions")
        .select("status,current_period_end,cancel_at_period_end,cancel_at,canceled_at,mercadopago_preapproval_version")
        .eq("user_id", user.id)
        .eq("mercadopago_preapproval_id", subscription.mercadopago_preapproval_id)
        .maybeSingle();

      if (latestError) {
        console.error("NOIR Mercado Pago cancellation refresh failed:", latestError);
        return NextResponse.json({ error: "No pudimos actualizar el estado de tu suscripción." }, { status: 503 });
      }
      if (!latest) {
        return NextResponse.json({ error: "No encontramos la suscripción para sincronizar la cancelación." }, { status: 404 });
      }

      const incomingVersion = typeof currentPreapproval.version === "number"
        && Number.isSafeInteger(currentPreapproval.version)
        && currentPreapproval.version >= 0
          ? currentPreapproval.version
          : null;
      const storedVersion = typeof latest.mercadopago_preapproval_version === "number"
        ? latest.mercadopago_preapproval_version
        : latest.mercadopago_preapproval_version === null
          ? null
          : Number(latest.mercadopago_preapproval_version);
      if (
        Number.isFinite(storedVersion)
        && storedVersion !== null
        && incomingVersion !== null
        && incomingVersion < storedVersion
      ) {
        // A later provider snapshot has already reached the database. Do not
        // let this older cancellation response overwrite that newer state.
        if (latest.status === "canceled" || Boolean(latest.canceled_at)) {
          synchronized = true;
          break;
        }
        return NextResponse.json({ error: "Mercado Pago cambió la suscripción después de la solicitud. El estado más reciente se sincronizará automáticamente." }, { status: 503 });
      }

      const periodEnd = latest.current_period_end as string | null;
      const retainsAccess = typeof periodEnd === "string" && Date.parse(periodEnd) > Date.now();
      let updateQuery = admin.from("subscriptions")
        .update({
          // A canceled provider subscription without a recorded paid period
          // remains incomplete until the webhook reconciles any delayed
          // approved invoice. Do not let replacement checkout overlap it.
          status: retainsAccess ? "active" : "incomplete",
          cancel_at_period_end: retainsAccess,
          cancel_at: retainsAccess ? periodEnd : null,
          canceled_at: latest.canceled_at || new Date().toISOString(),
          mercadopago_preapproval_version: incomingVersion === null
            ? storedVersion
            : storedVersion === null
              ? incomingVersion
              : Math.max(storedVersion, incomingVersion),
        })
        .eq("user_id", user.id)
        .eq("mercadopago_preapproval_id", subscription.mercadopago_preapproval_id)
        .eq("status", latest.status);
      updateQuery = latest.cancel_at_period_end === null
        ? updateQuery.is("cancel_at_period_end", null)
        : updateQuery.eq("cancel_at_period_end", Boolean(latest.cancel_at_period_end));
      updateQuery = latest.cancel_at === null
        ? updateQuery.is("cancel_at", null)
        : updateQuery.eq("cancel_at", latest.cancel_at);
      updateQuery = latest.canceled_at === null
        ? updateQuery.is("canceled_at", null)
        : updateQuery.eq("canceled_at", latest.canceled_at);
      updateQuery = storedVersion === null
        ? updateQuery.is("mercadopago_preapproval_version", null)
        : updateQuery.eq("mercadopago_preapproval_version", storedVersion);
      const conditionalUpdate = periodEnd === null
        ? updateQuery.is("current_period_end", null)
        : updateQuery.eq("current_period_end", periodEnd);
      const { data: updatedRow, error: updateError } = await conditionalUpdate
        .select("user_id")
        .maybeSingle();

      if (updateError) {
        console.error("NOIR Mercado Pago cancellation sync failed:", updateError);
        return NextResponse.json({ error: "Mercado Pago confirmó la cancelación, pero no pudimos actualizar tu cuenta. La notificación sincronizará el estado." }, { status: 503 });
      }
      if (updatedRow) {
        synchronized = true;
        break;
      }
    }

    if (!synchronized) {
      return NextResponse.json({ error: "La suscripción cambió durante la cancelación. Vuelve a intentarlo para sincronizar el estado." }, { status: 503 });
    }

    const parsedReference = parseNOIRExternalReference(subscription.mercadopago_external_reference);
    if (parsedReference) {
      const { error: releaseError } = await admin.from("checkout_attempts")
        .delete()
        .eq("user_id", user.id)
        .eq("attempt_id", parsedReference.attemptId);
      if (releaseError) {
        console.error("NOIR Mercado Pago checkout lock release after cancellation failed:", releaseError);
        return NextResponse.json({ error: "La cancelación se confirmó, pero no pudimos liberar el intento de pago. Vuelve a intentarlo." }, { status: 503 });
      }
    }

    return NextResponse.redirect(new URL("/cuenta?subscription=cancelled", siteOrigin), 303);
  } catch (error) {
    console.error("NOIR Mercado Pago cancellation failed:", error);
    return NextResponse.json({ error: "No se pudo cancelar la suscripción de Mercado Pago." }, { status: 502 });
  }
}

