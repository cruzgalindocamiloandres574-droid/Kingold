import Stripe from "stripe";
import { isStripeTestRuntimeAllowed } from "@/lib/stripe-test-guard";
import {createClient} from "@/lib/supabase/server";
import {createClient as createSupabaseClient} from "@supabase/supabase-js";
import {NextResponse} from "next/server";

export const runtime = "nodejs";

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

export async function GET() {
  if (!isStripeTestRuntimeAllowed()) {
    return NextResponse.json({
      ready: false,
      stripeConfigured: false,
      message: "El checkout de prueba de Stripe solo está disponible en un entorno Preview con Supabase aislada.",
    }, { headers: { "Cache-Control": "no-store" } });
  }
  const readiness = await getPremiumCatalogReadiness();
  if (!readiness.configured || readiness.error) {
    return NextResponse.json({ ready: false, error: "No se pudo verificar el catálogo Premium." }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
  const stripeSecret = process.env.STRIPE_SECRET_KEY || process.env.stripe_secret_client;
  const stripeWebhookSecret = process.env.STRIPE_WEBHOOK_SECRET?.trim();
  const stripePrice = process.env.STRIPE_PRICE_ID?.trim();
  const stripeConfigured = typeof stripeSecret === "string"
    && /^(?:sk|rk)_test_/.test(stripeSecret)
    && Boolean(stripePrice)
    && Boolean(stripeWebhookSecret && /^whsec_/.test(stripeWebhookSecret));
  return NextResponse.json({
    ready: readiness.count > 0 && stripeConfigured,
    stripeConfigured,
    premiumContentCount: readiness.count,
    message: readiness.count > 0 ? "El catálogo Premium tiene contenido listo." : "No hay contenido Premium con fuente y derechos comerciales verificados.",
  }, { headers: { "Cache-Control": "no-store" } });
}

const BILLING_IN_PROGRESS = new Set([
  "active",
  "trialing",
  "past_due",
  "unpaid",
  "paused",
  "incomplete",
]);

type BillingSubscription = {
  status: string;
  current_period_end?: string | null;
  canceled_at?: string | null;
};

function isBlockingSubscription(subscription: BillingSubscription): boolean {
  if (!BILLING_IN_PROGRESS.has(subscription.status)) return false;
  if (subscription.status === "active" && subscription.canceled_at) {
    if (typeof subscription.current_period_end !== "string") return true;
    const periodEnd = Date.parse(subscription.current_period_end);
    return !Number.isFinite(periodEnd) || periodEnd > Date.now();
  }
  return true;
}

export async function POST() {
  try {
    if (!isStripeTestRuntimeAllowed()) {
      return NextResponse.json({
        error: "Stripe de prueba está deshabilitado fuera de un Preview con una base Supabase aislada.",
        code: "STRIPE_TEST_RUNTIME_NOT_ISOLATED",
      }, { status: 503 });
    }
    const secret = process.env.STRIPE_SECRET_KEY || process.env.stripe_secret_client;
    if (!secret) return NextResponse.json({error:"Stripe no está configurado."},{status:503});
    if (!/^(?:sk|rk)_test_/.test(secret)) {
      return NextResponse.json({error:"NOIR VAULT permanece en modo de prueba. No se aceptan claves de Stripe en modo real."},{status:503});
    }
    const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET?.trim();
    if (!webhookSecret || !/^whsec_/.test(webhookSecret)) {
      return NextResponse.json({error:"Falta configurar el secreto de firma del webhook de Stripe de prueba."},{status:503});
    }

    const supabase = await createClient();
    const {data:{user}, error:authError} = await supabase.auth.getUser();
    if (authError || !user) return NextResponse.json({error:"Debes iniciar sesión."},{status:401});

    const premiumReadiness = await getPremiumCatalogReadiness();
    if (!premiumReadiness.configured || premiumReadiness.error) return NextResponse.json({ error: "No pudimos verificar que la biblioteca Premium esté lista." }, { status: 503 });
    if (premiumReadiness.count === 0) return NextResponse.json({
      error: "La membresía está cerrada temporalmente: todavía no hay títulos Premium con fuente y derechos comerciales verificados.",
      code: "PREMIUM_LIBRARY_NOT_READY",
    }, { status: 409 });

    const price = process.env.STRIPE_PRICE_ID;
    if (!price) return NextResponse.json({error:"Falta configurar el precio mensual de NOIR PREMIUM."},{status:503});

    // Reuse the Stripe customer recorded by the signed webhook and avoid
    // creating another paid subscription for the same NOIR VAULT account.
    const {data:existingSubscriptions,error:subscriptionError} = await supabase
      .from("subscriptions")
      .select("status,stripe_customer_id,current_period_end,canceled_at")
      .eq("user_id",user.id)
      .in("status", ["active", "trialing", "past_due", "unpaid", "paused", "incomplete"])
      .order("created_at",{ascending:false});

    if (subscriptionError) {
      console.error("NOIR subscription lookup error:",subscriptionError);
      return NextResponse.json({error:"No pudimos verificar tu suscripción. Inténtalo de nuevo."},{status:503});
    }

    const currentSubscription = (existingSubscriptions || []).find((item) =>
      isBlockingSubscription(item)
    );
    if (currentSubscription) {
      return NextResponse.json({
        error:"Ya tienes una suscripción activa o pendiente. Revísala desde Mi cuenta antes de iniciar otra.",
        code:"SUBSCRIPTION_ALREADY_EXISTS",
      },{status:409});
    }

    const customerId = (existingSubscriptions || []).find((item) => item.stripe_customer_id)?.stripe_customer_id;
    const configuredBaseUrl = process.env.NEXT_PUBLIC_SITE_URL;
    if (!configuredBaseUrl) {
      return NextResponse.json({error:"Falta configurar la URL pública del sitio."},{status:503});
    }
    const baseUrl = new URL(configuredBaseUrl);
    if (baseUrl.protocol !== "https:" && (process.env.NODE_ENV === "production" || baseUrl.protocol !== "http:")) {
      return NextResponse.json({error:"La URL pública de NOIR VAULT no es válida."},{status:503});
    }
    const origin = baseUrl.origin;

    // Atomically allow only one in-flight Checkout Session per user.
    // The returned attempt ID also binds later webhooks to this exact attempt.
    const {data:lockAttemptId,error:lockError} = await supabase.rpc("acquire_checkout_attempt");
    if (lockError) {
      console.error("NOIR checkout lock error:",lockError);
      return NextResponse.json({error:"No pudimos proteger el inicio de pago. Inténtalo de nuevo."},{status:503});
    }
    if (typeof lockAttemptId !== "string" || !lockAttemptId) {
      return NextResponse.json({
        error:"Ya hay un intento de pago abierto para tu cuenta. Termina ese proceso o espera a que expire antes de intentarlo de nuevo.",
        code:"CHECKOUT_IN_PROGRESS",
      },{status:409});
    }

    // Mercado Pago can finish a pending preapproval while this Stripe request
    // is waiting for the shared lock. Recheck after acquiring it so both
    // providers cannot open concurrent subscriptions for the same user.
    const { data: lockedSubscriptions, error: lockedSubscriptionError } = await supabase
      .from("subscriptions")
      .select("status,current_period_end,canceled_at")
      .eq("user_id", user.id)
      .in("status", ["active", "trialing", "past_due", "unpaid", "paused", "incomplete"])
      .order("created_at", { ascending: false });
    if (lockedSubscriptionError || (lockedSubscriptions || []).some((item) =>
      isBlockingSubscription(item)
    )) {
      const { error: releaseError } = await supabase
        .from("checkout_attempts")
        .delete()
        .eq("user_id", user.id)
        .eq("attempt_id", lockAttemptId);
      if (releaseError) console.error("NOIR Stripe checkout lock release after subscription recheck failed:", releaseError);
      return NextResponse.json({
        error: lockedSubscriptionError
          ? "No pudimos verificar tu suscripción. Inténtalo de nuevo en unos momentos."
          : "Ya existe una suscripción activa o pendiente. Revísala desde Mi cuenta antes de iniciar otra.",
        code: lockedSubscriptionError ? "SUBSCRIPTION_CHECK_UNAVAILABLE" : "SUBSCRIPTION_ALREADY_EXISTS",
      }, { status: lockedSubscriptionError ? 503 : 409 });
    }

    // Revalidate and renew the exact lock immediately before asking Stripe
    // to create a session. A stalled request must not proceed after its lock
    // expired and another provider/request acquired a different attempt.
    const { data: renewedLock, error: renewLockError } = await supabase.rpc(
      "acquire_checkout_attempt_for_id",
      { p_attempt_id: lockAttemptId },
    );
    if (renewLockError || renewedLock !== true) {
      const { error: releaseError } = await supabase.from("checkout_attempts")
        .delete()
        .eq("user_id", user.id)
        .eq("attempt_id", lockAttemptId);
      if (releaseError) console.error("NOIR Stripe stale checkout lock cleanup failed:", releaseError);
      return NextResponse.json({
        error: renewLockError
          ? "No pudimos confirmar que el intento de pago siga protegido. Inténtalo de nuevo."
          : "El bloqueo de pago cambió mientras preparábamos Stripe. Inténtalo de nuevo.",
        code: renewLockError ? "CHECKOUT_LOCK_UNAVAILABLE" : "CHECKOUT_IN_PROGRESS",
      }, { status: renewLockError ? 503 : 409 });
    }

    const stripe = new Stripe(secret);
    try {
      const session = await stripe.checkout.sessions.create({
        mode:"subscription",
        line_items:[{price,quantity:1}],
        client_reference_id:user.id,
        metadata:{user_id:user.id,checkout_attempt_id:lockAttemptId},
        subscription_data:{metadata:{user_id:user.id,checkout_attempt_id:lockAttemptId}},
        success_url:origin+"/cuenta?checkout=success",
        cancel_url:origin+"/planes",
        expires_at:Math.floor(Date.now()/1000)+31*60,
        ...(customerId ? {customer:customerId} : {customer_email:user.email || undefined}),
      });
      if (!session.url) throw new Error("Stripe no devolvió una URL de pago.");
      // Keep the lock until the signed webhook confirms completion or expiry.
      return NextResponse.json({url:session.url});
    } catch (error) {
      // A definitive Stripe 4xx (except rate limiting) means no session was
      // created, so release this attempt. Network/5xx errors remain locked
      // until TTL expiry because Stripe may have created a session before timeout.
      const statusCode = (error as {statusCode?:number})?.statusCode;
      if (typeof statusCode === "number" && statusCode >= 400 && statusCode < 500 && statusCode !== 429) {
        const {error:releaseError} = await supabase
          .from("checkout_attempts")
          .delete()
          .eq("user_id",user.id)
          .eq("attempt_id",lockAttemptId);
        if (releaseError) console.error("NOIR checkout lock release error:",releaseError);
      }
      throw error;
    }
  } catch (error) {
    console.error("NOIR checkout error:", error);
    return NextResponse.json({error:"No se pudo iniciar el pago. Comprueba la configuración de Stripe o inténtalo más tarde."},{status:502});
  }
}
