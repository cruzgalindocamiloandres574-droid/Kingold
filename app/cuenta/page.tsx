import Image from "next/image";
import {createClient} from "@/lib/supabase/server";
import {redirect} from "next/navigation";
import Link from "next/link";
import { isStripeTestRuntimeAllowed } from "@/lib/stripe-test-guard";

const labels:Record<string,string> = {
  active:"Activa",
  trialing:"En periodo de prueba",
  past_due:"Pago pendiente",
  canceled:"Cancelada",
  unpaid:"Sin pago",
  incomplete:"Pendiente de completar",
  incomplete_expired:"Expirada",
  paused:"Pausada"
};

export default async function Account() {
  const supabase = await createClient();
  const {data:{user}} = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const {data:profile} = await supabase.from("profiles").select("role").eq("id",user.id).maybeSingle();
  const {data:subscription} = await supabase.from("subscriptions")
    .select("id,status,current_period_end,stripe_customer_id,cancel_at_period_end,cancel_at,canceled_at,payment_provider,mercadopago_preapproval_id").eq("user_id",user.id)
    .order("created_at",{ascending:false}).limit(1).maybeSingle();

  const {data:progressRows} = await supabase.from("watch_progress")
    .select("movie_id,seconds_watched,track_index,updated_at")
    .eq("user_id",user.id).order("updated_at",{ascending:false}).limit(10);
  const movieIds = [...new Set((progressRows || []).map((item) => item.movie_id))];
  const {data:progressMovies} = movieIds.length
    ? await supabase.from("movies").select("id,title,poster_url,status,video_url,fallback_video_url,audio_url,audio_tracks,chapter_count")
        .in("id",movieIds).eq("published",true)
    : {data:[]};
  const movieById = new Map((progressMovies || []).map((movie) => [movie.id,movie]));
  const continueWatching = (progressRows || []).flatMap((item) => {
    const movie = movieById.get(item.movie_id);
    if (!movie || movie.status !== "available" || (!movie.video_url && !movie.fallback_video_url && !movie.audio_url && !(Array.isArray(movie.audio_tracks) && movie.audio_tracks.length))) return [];
    return [{ ...item, movie }];
  });

  const stripePortalAvailable = isStripeTestRuntimeAllowed();
  const mercadoPagoPaidPeriodOpen = typeof subscription?.current_period_end === "string"
    && Date.parse(subscription.current_period_end) > Date.now();
  const mercadoPagoPaused = subscription?.payment_provider === "mercadopago"
    && subscription.status === "active"
    && Boolean(subscription.cancel_at_period_end)
    && !subscription.canceled_at;
  const mercadoPagoCancellationReconciliationPending = subscription?.payment_provider === "mercadopago"
    && subscription.status === "incomplete"
    && Boolean(subscription.canceled_at)
    && !mercadoPagoPaidPeriodOpen;
  const mercadoPagoCancellationEnded = subscription?.payment_provider === "mercadopago"
    && Boolean(subscription.canceled_at)
    && subscription.status !== "incomplete"
    && !mercadoPagoPaidPeriodOpen;

  return <main className="section">
    <Link href="/">NOIR VAULT</Link>
    <h1>Mi cuenta</h1>
    <p><Link className="btn" href="/mi-lista">ABRIR MI BIBLIOTECA · FAVORITOS Y CONTINUAR VIENDO</Link></p>
    <p>Sesión iniciada como {user.email}</p>
    {profile?.role === "admin" && <p><a className="btn" href="/admin">ABRIR ADMINISTRACIÓN</a></p>}
    <section style={{maxWidth:520,marginTop:28,padding:24,border:"1px solid #39332a",borderRadius:12}}>
      <small>NOIR PREMIUM</small>
      <h2>{mercadoPagoPaused
        ? "Pausada"
        : mercadoPagoCancellationReconciliationPending
          ? "Cancelación en verificación"
          : mercadoPagoCancellationEnded
            ? "Cancelada"
          : subscription
            ? subscription.cancel_at_period_end && ["active","trialing"].includes(subscription.status)
              ? "Cancelación programada"
              : labels[subscription.status] || subscription.status
            : "Sin suscripción activa"}</h2>
      {mercadoPagoPaused ? (
        <p role="status">
          Tu suscripción está pausada en Mercado Pago y no se renovará automáticamente. Puedes cancelarla definitivamente desde aquí.
          {subscription?.current_period_end && Date.parse(subscription.current_period_end) > Date.now()
            ? <> Conservas el acceso NOIR PREMIUM hasta {new Date(subscription.current_period_end).toLocaleDateString("es-CO",{dateStyle:"long",timeZone:"America/Bogota"})}.</>
            : subscription?.current_period_end
              ? " Tu periodo de acceso ya terminó."
              : null}
        </p>
      ) : mercadoPagoCancellationReconciliationPending ? (
        <p role="status">Mercado Pago confirmó la cancelación, pero todavía se está conciliando si existe una factura aprobada pendiente de notificación. No se abrirá otra suscripción hasta resolver ese estado.</p>
      ) : mercadoPagoCancellationEnded ? (
        <p role="status">{subscription?.current_period_end ? "La suscripción de Mercado Pago está cancelada y el periodo de acceso Premium ya terminó." : "La suscripción de Mercado Pago fue cancelada antes de registrar un periodo de pago."}</p>
      ) : subscription?.cancel_at_period_end && ["active","trialing"].includes(subscription.status) ? (
        <p role="status">
          La renovación automática está desactivada.{" "}
          {subscription.cancel_at || subscription.current_period_end
            ? <>Conservas el acceso NOIR PREMIUM hasta {new Date(subscription.cancel_at || subscription.current_period_end).toLocaleDateString("es-CO",{dateStyle:"long",timeZone:"America/Bogota"})}.</>
            : "Conservas el acceso hasta el final del periodo de facturación."}
        </p>
      ) : subscription?.current_period_end ? (
        <p>Periodo hasta: {new Date(subscription.current_period_end).toLocaleDateString("es-CO",{dateStyle:"long",timeZone:"America/Bogota"})}</p>
      ) : null}
      {subscription?.status === "past_due" && <p role="alert">Hay un pago pendiente. Actualiza tu método de pago desde el portal de facturación para recuperar el acceso Premium.</p>}
      {subscription?.status === "unpaid" && <p role="alert">El pago no se ha completado. El acceso Premium está suspendido hasta regularizar la suscripción.</p>}
      {!subscription && <p>Elige un plan para acceder al catálogo premium cuando el servicio esté habilitado.</p>}
      <a className="btn" href="/planes">{subscription ? "VER PLANES" : "ELEGIR PLAN"}</a>
      {subscription?.stripe_customer_id && stripePortalAvailable && <form action="/api/portal" method="post" style={{marginTop:12}}><button className="btn" type="submit">GESTIONAR MI SUSCRIPCIÓN</button></form>}
      {subscription?.payment_provider === "mercadopago" && subscription.mercadopago_preapproval_id && (
        <form action="/api/mercadopago/cancel" method="post" style={{marginTop:12}}>
          <input type="hidden" name="subscription_id" value={subscription.id} />
          <button className="btn" type="submit">
            {subscription.canceled_at || subscription.status === "canceled"
              ? "REINTENTAR LIBERAR EL BLOQUEO DE PAGO"
              : "CANCELAR SUSCRIPCIÓN DE MERCADO PAGO"}
          </button>
        </form>
      )}
      {subscription?.payment_provider === "mercadopago" && <p><small>Proveedor de facturación: Mercado Pago</small></p>}
      {subscription?.payment_provider === "stripe" && <p><small>Proveedor de facturación: Stripe</small></p>}
    </section>
    <section style={{maxWidth:760,marginTop:28,padding:24,border:"1px solid #39332a",borderRadius:12}}>
      <small>MI ACTIVIDAD</small>
      <h2>Seguir viendo</h2>
      {continueWatching.length ? <div style={{display:"grid",gap:14,marginTop:16}}>
        {continueWatching.map((item) => <div key={item.movie_id} style={{display:"flex",alignItems:"center",gap:16,borderBottom:"1px solid #39332a",paddingBottom:14}}>
          {item.movie.poster_url && <Image src={item.movie.poster_url} alt="" width={64} height={88} unoptimized style={{width:64,height:88,objectFit:"cover",borderRadius:6}}/>}
          <div style={{flex:1,minWidth:0}}>
            <strong>{item.movie.title}</strong>
            <p style={{margin:"6px 0",opacity:.75}}>{!item.movie.video_url && Array.isArray(item.movie.audio_tracks) && item.movie.audio_tracks.length > 1 ? "Capítulo " + (Math.min(Number(item.track_index || 0), item.movie.audio_tracks.length - 1) + 1) + " · " + (item.movie.audio_tracks[Math.min(Number(item.track_index || 0), item.movie.audio_tracks.length - 1)]?.label || "Pista") : item.movie.audio_url && !item.movie.video_url ? "Escuchado hasta" + (item.movie.chapter_count ? " · " + item.movie.chapter_count + " capítulos" : "") : "Visto hasta"} {Math.floor(item.seconds_watched / 60)}:{String(item.seconds_watched % 60).padStart(2,"0")}</p>
            <small>{new Date(item.updated_at).toLocaleDateString("es-CO",{dateStyle:"medium",timeZone:"America/Bogota"})}</small>
          </div>
          <a className="btn" href={"/?watch="+encodeURIComponent(item.movie_id)+"&track="+encodeURIComponent(String(item.track_index || 0))+"#catalogo"}>CONTINUAR</a>
        </div>)}
      </div> : <p style={{opacity:.75}}>Las películas que empieces a ver aparecerán aquí para que puedas continuar después.</p>}
    </section>
    <form action="/auth/logout" method="post" style={{marginTop:28}}><button className="btn">CERRAR SESIÓN</button></form>
  </main>;
}
