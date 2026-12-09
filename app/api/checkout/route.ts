import Stripe from "stripe";
import {createClient} from "@/lib/supabase/server";
import {createClient as createSupabaseClient} from "@supabase/supabase-js";
import {NextResponse} from "next/server";
import { getStripeTestConfig } from "@/lib/stripe-test-config";
import { hasSafePremiumPlayback } from "@/lib/premium-playback-readiness";
import { isSameOriginWrite } from "@/lib/same-origin-write";

export const runtime = "nodejs";

async function getPremiumCatalogReadiness() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key || key.startsWith("sb_publishable_")) return { configured: false, count: 0, error: null as unknown };
  const admin = createSupabaseClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } });
  const pageSize = 500;
  let offset = 0;
  let playableCount = 0;

  // Query broadly for records with a possible media field, then apply the same
  // strict URL/provider allowlists used by the catalogue and player.
  while (true) {
    const { data, error } = await admin.from("movies")
      .select("id,video_url,fallback_video_url,audio_url,audio_tracks,content_metadata")
      .eq("published", true).eq("status", "available").eq("requires_premium", true)
      .eq("content_metadata->>commercial_reuse_permitted", "true")
      .not("content_metadata->>commercial_reuse_basis", "is", null)
      .neq("content_metadata->>commercial_reuse_basis", "")
      .not("content_metadata->>license_basis", "is", null)
      .neq("content_metadata->>license_basis", "")
      .is("content_metadata->>rights_review_note", null)
      .is("content_metadata->>commercial_reuse_review_note", null)
      .or("content_metadata->>license_url.imatch.^https://[a-z0-9],content_metadata->>rights_evidence_url.imatch.^https://[a-z0-9],content_metadata->>source_page_url.imatch.^https://[a-z0-9]")
      .or("video_url.not.is.null,fallback_video_url.not.is.null,audio_url.not.is.null,audio_tracks.not.is.null,content_metadata->>external_embed_url.not.is.null")
      .range(offset, offset + pageSize - 1);

    if (error) return { configured: true, count: 0, error };
    const rows = data || [];
    playableCount += rows.filter((row) => hasSafePremiumPlayback(row)).length;
    if (rows.length < pageSize) break;
    offset += rows.length;
  }

  return { configured: true, count: playableCount, error: null };
}

export async function GET() {
  const readiness = await getPremiumCatalogReadiness();
  if (!readiness.configured || readiness.error) {
    return NextResponse.json({ ready: false, error: "No se pudo verificar el catálogo Premium." }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
  return NextResponse.json({
    ready: readiness.count > 0,
    stripeConfigured: Boolean(getStripeTestConfig()),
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

export async function POST(request: Request) {
  if (!isSameOriginWrite(request.headers.get("origin"), request.url)) {
    return NextResponse.json({ error: "La solicitud de pago debe proceder de NOIR VAULT." }, { status: 403, headers: { "Cache-Control": "no-store" } });
  }
  try {
    const stripeConfig = getStripeTestConfig();
    if (!stripeConfig) {
      return NextResponse.json({
        error: "Stripe de prueba solo está disponible en una vista previa conectada a una base Supabase aislada.",
        code: "STRIPE_TEST_ENVIRONMENT_NOT_CONFIGURED",
      }, { status: 503 });
    }
    const secret = stripeConfig.secretKey;

    const supabase = await createClient();
    const {data:{user}, error:authError} = await supabase.auth.getUser();
    if (authError || !user) return NextResponse.json({error:"Debes iniciar sesión."},{status:401});

    const premiumReadiness = await getPremiumCatalogReadiness();
    if (!premiumReadiness.configured || premiumReadiness.error) return NextResponse.json({ error: "No pudimos verificar que la biblioteca Premium esté lista." }, { status: 503 });
    if (premiumReadiness.count === 0) return NextResponse.json({
      error: "La membresía está cerrada temporalmente: todavía no hay títulos Premium con fuente y derechos comerciales verificados.",
      code: "PREMIUM_LIBRARY_NOT_READY",
    }, { status: 409 });

    const price = stripeConfig.priceId;
    if (!price) return NextResponse.json({error:"Falta configurar el precio mensual de NOIR PREMIUM."},{status:503});

    // Reuse the Stripe customer recorded by the signed webhook and avoid
    // creating another paid subscription for the same NOIR VAULT account.
    const {data:existingSubscriptions,error:subscriptionError} = await supabase
      .from("subscriptions")
      .select("status,stripe_customer_id")
      .eq("user_id",user.id)
      .order("created_at",{ascending:false})
      .limit(25);

    if (subscriptionError) {
      console.error("NOIR subscription lookup error:",subscriptionError);
      return NextResponse.json({error:"No pudimos verificar tu suscripción. Inténtalo de nuevo."},{status:503});
    }

    const currentSubscription = (existingSubscriptions || []).find((item) =>
      BILLING_IN_PROGRESS.has(item.status)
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

    // A signed webhook can persist a paid subscription just before releasing
    // its checkout lock. Recheck billing after acquiring the lock so another
    // Checkout Session cannot slip through that hand-off window.
    const {data:lockedSubscriptions,error:lockedSubscriptionError} = await supabase
      .from("subscriptions")
      .select("status")
      .eq("user_id",user.id)
      .order("created_at",{ascending:false})
      .limit(25);

    if (lockedSubscriptionError || (lockedSubscriptions || []).some((item) =>
      BILLING_IN_PROGRESS.has(item.status)
    )) {
      const {error:releaseError} = await supabase
        .from("checkout_attempts")
        .delete()
        .eq("user_id",user.id)
        .eq("attempt_id",lockAttemptId);
      if (releaseError) console.error("NOIR Stripe lock release after billing recheck failed:",releaseError);
      if (lockedSubscriptionError) {
        console.error("NOIR Stripe post-lock subscription lookup failed:",lockedSubscriptionError);
        return NextResponse.json({error:"No pudimos verificar tu suscripción. Inténtalo de nuevo."},{status:503});
      }
      return NextResponse.json({
        error:"Ya tienes una suscripción activa o pendiente. Revísala desde Mi cuenta antes de iniciar otra.",
        code:"SUBSCRIPTION_ALREADY_EXISTS",
      },{status:409});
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
