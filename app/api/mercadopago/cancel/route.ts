import { createClient } from "@/lib/supabase/server";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { getMercadoPagoConfig, mercadoPagoRequest } from "@/lib/mercadopago";

export const runtime = "nodejs";

type PreapprovalUpdate = {
  id?: string;
  collector_id?: number | string;
  status?: string;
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

export async function POST() {
  try {
    const config = getMercadoPagoConfig();
    if (!config) {
      return NextResponse.json({ error: "La gestión de Mercado Pago solo está disponible en el entorno de pruebas configurado." }, { status: 503 });
    }
    const siteOrigin = getSafeSiteOrigin();
    if (!siteOrigin) return NextResponse.json({ error: "La URL pública de NOIR VAULT no está configurada correctamente." }, { status: 503 });

    const supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) return NextResponse.json({ error: "Debes iniciar sesión." }, { status: 401 });

    const { data: subscription, error: lookupError } = await supabase.from("subscriptions")
      .select("mercadopago_preapproval_id,current_period_end,status,cancel_at_period_end")
      .eq("user_id", user.id)
      .eq("payment_provider", "mercadopago")
      .not("mercadopago_preapproval_id", "is", null)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (lookupError) {
      console.error("NOIR Mercado Pago cancellation lookup failed:", lookupError);
      return NextResponse.json({ error: "No pudimos consultar tu suscripción." }, { status: 503 });
    }
    if (!subscription?.mercadopago_preapproval_id) {
      return NextResponse.json({ error: "No encontramos una suscripción de Mercado Pago para tu cuenta." }, { status: 404 });
    }
    if (subscription.cancel_at_period_end || subscription.status === "canceled") {
      return NextResponse.json({ error: "La suscripción ya está cancelada o tiene la cancelación programada." }, { status: 409 });
    }

    const currentPreapproval = await mercadoPagoRequest<PreapprovalUpdate>(
      `/preapproval/${encodeURIComponent(subscription.mercadopago_preapproval_id)}`,
      { method: "GET" },
    );
    if (String(currentPreapproval.collector_id || "") !== config.testCollectorId) {
      return NextResponse.json({ error: "La suscripción no pertenece a la cuenta vendedora de prueba configurada." }, { status: 403 });
    }
    if (currentPreapproval.status === "canceled" || currentPreapproval.status === "cancelled") {
      return NextResponse.json({ error: "Mercado Pago ya registra esta suscripción como cancelada." }, { status: 409 });
    }

    const updated = await mercadoPagoRequest<PreapprovalUpdate>(
      `/preapproval/${encodeURIComponent(subscription.mercadopago_preapproval_id)}`,
      { method: "PUT", body: JSON.stringify({ status: "canceled" }) },
    );
    if (updated.status !== "canceled" && updated.status !== "cancelled") {
      return NextResponse.json({ error: "Mercado Pago no confirmó la cancelación." }, { status: 502 });
    }

    const adminKey = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    if (!adminKey || !supabaseUrl || adminKey.startsWith("sb_publishable_")) {
      return NextResponse.json({ error: "La gestión de facturación no está configurada en el servidor." }, { status: 503 });
    }
    const admin = createSupabaseClient(supabaseUrl, adminKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const periodEnd = subscription.current_period_end;
    const retainsAccess = typeof periodEnd === "string" && Date.parse(periodEnd) > Date.now();
    const now = new Date().toISOString();
    const { error: updateError } = await admin.from("subscriptions")
      .update({
        status: retainsAccess ? "active" : "canceled",
        cancel_at_period_end: retainsAccess,
        cancel_at: retainsAccess ? periodEnd : null,
        canceled_at: now,
      })
      .eq("user_id", user.id)
      .eq("mercadopago_preapproval_id", subscription.mercadopago_preapproval_id);

    if (updateError) {
      console.error("NOIR Mercado Pago cancellation sync failed:", updateError);
      return NextResponse.json({ error: "Mercado Pago confirmó la cancelación, pero no pudimos actualizar tu cuenta. La notificación sincronizará el estado." }, { status: 503 });
    }

    return NextResponse.redirect(new URL("/cuenta?subscription=cancelled", siteOrigin), 303);
  } catch (error) {
    console.error("NOIR Mercado Pago cancellation failed:", error);
    return NextResponse.json({ error: "No se pudo cancelar la suscripción de Mercado Pago." }, { status: 502 });
  }
}

