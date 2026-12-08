"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

export default function Plans() {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [returnedFromLogin, setReturnedFromLogin] = useState(false);
  const [premiumReady, setPremiumReady] = useState(false);
  const [stripeConfigured, setStripeConfigured] = useState(false);
  const [checkingPremium, setCheckingPremium] = useState(true);

  const checkout = useCallback(async () => {
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch("/api/checkout", { method: "POST" });
      const data = await response.json().catch(() => ({}));
      if (response.status === 401) {
        setMessage("Para continuar, inicia sesión o crea tu cuenta. Te devolveremos automáticamente al pago.");
        return;
      }
      if (response.status === 409 && data.code === "PREMIUM_LIBRARY_NOT_READY") {
        setMessage(data.error || "La biblioteca Premium aún no está lista para la membresía.");
        return;
      }
      if (response.status === 409 && data.code === "SUBSCRIPTION_ALREADY_EXISTS") {
        setMessage("Ya existe una suscripción activa o pendiente en tu cuenta. Revisa su estado desde Mi cuenta.");
        return;
      }
      if (!response.ok || !data.url) {
        setMessage(data.error || "No se pudo iniciar el pago. Inténtalo de nuevo más tarde.");
        return;
      }
      window.location.assign(data.url);
    } catch {
      setMessage("No pudimos conectar con el servicio de pago. Comprueba tu conexión e inténtalo de nuevo.");
    } finally {
      setBusy(false);
    }
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setReturnedFromLogin(params.get("checkout") === "1");
  }, []);

  useEffect(() => {
    let active = true;
    void fetch("/api/checkout", { cache: "no-store" })
      .then(async (response) => {
        const data = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(data.error || "No se pudo comprobar la membresía.");
        if (active) {
          setPremiumReady(data.ready === true);
          setStripeConfigured(data.stripeConfigured === true);
        }
      })
      .catch(() => {
        if (active) {
          setPremiumReady(false);
          setStripeConfigured(false);
        }
      })
      .finally(() => { if (active) setCheckingPremium(false); });
    return () => { active = false; };
  }, []);

  return (
    <main className="section">
      <Link href="/">← NOIR VAULT</Link>
      <small>SUSCRIPCIÓN</small>
      <h1>NOIR PREMIUM</h1>
      <p>Una membresía mensual para acompañar la biblioteca curada de NOIR VAULT.</p>
      <div className="membershipPrice membershipPricePending">
        <strong>PRECIO POR DEFINIR</strong>
        <span>MONEDA, IMPUESTOS Y RENOVACIÓN SE PUBLICARÁN ANTES DE LA VENTA</span>
      </div>
      {returnedFromLogin && (
        <p role="status" aria-live="polite" style={{ maxWidth: 520, marginTop: 18 }}>
          Tu sesión está iniciada. No abriremos un pago automáticamente: pulsa “SUSCRIBIRME” solo cuando decidas continuar.
        </p>
      )}
      <p role="status" aria-live="polite" style={{ maxWidth: 560, marginTop: 18 }}>
        {checkingPremium ? "Comprobando el catálogo y la conexión de Stripe…" : !stripeConfigured
          ? "El pago de prueba no está configurado en este entorno. Requiere credenciales privadas de servidor, un catálogo Premium con derechos verificados y Stripe en modo de prueba. No se realizan cobros."
          : premiumReady
            ? "Hay contenido exclusivo con fuente y derechos comerciales verificados. La compra sigue en modo de prueba."
            : "La membresía todavía no está a la venta: primero deben publicarse títulos exclusivos con reproducción y derechos comerciales verificados."}
      </p>
      <button className="btn" onClick={checkout} disabled={busy || checkingPremium || !premiumReady || !stripeConfigured}>
        {busy ? "CONECTANDO CON STRIPE…" : checkingPremium ? "COMPROBANDO…" : !stripeConfigured ? "PAGO DE PRUEBA DESHABILITADO" : premiumReady ? "SUSCRIBIRME" : "MEMBRESÍA EN PREPARACIÓN"}
      </button>
      {message && (
        <p role="alert" aria-live="polite" style={{ maxWidth: 520, marginTop: 18 }}>
          {message}
        </p>
      )}
      <p style={{ marginTop: 18 }}>
        ¿Aún no tienes cuenta? <Link href={"/registro?next=" + encodeURIComponent("/planes?checkout=1")}>Crear cuenta</Link>
        {" · "}
        <Link href={"/login?next=" + encodeURIComponent("/planes?checkout=1")}>Iniciar sesión</Link>
      </p>
      <p className="note">
        El pago de prueba sigue cerrado en este Preview hasta completar las credenciales privadas de servidor y validar contenido Premium. Producción permanece cerrada y no acepta cobros ni suscripciones de prueba.
      </p>
    </main>
  );
}
