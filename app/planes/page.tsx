"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";

export default function Plans() {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [returnedFromLogin, setReturnedFromLogin] = useState(false);
  const [premiumReady, setPremiumReady] = useState(false);
  const [providerConfigured, setProviderConfigured] = useState(false);
  const [providerPremiumReady, setProviderPremiumReady] = useState(false);
  const [stripeConfigured, setStripeConfigured] = useState(false);
  const [stripePremiumReady, setStripePremiumReady] = useState(false);
  const [checkingPremium, setCheckingPremium] = useState(true);
  const [readinessError, setReadinessError] = useState("");
  const readinessRequestId = useRef(0);

  const checkoutStripe = useCallback(async () => {
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch("/api/checkout", { method: "POST" });
      const data = await response.json().catch(() => ({}));
      if (response.status === 401) {
        setMessage("Para continuar con Stripe, inicia sesión o crea tu cuenta. Te devolveremos a los planes.");
        return;
      }
      if (response.status === 409 && data.code === "PREMIUM_LIBRARY_NOT_READY") {
        setStripePremiumReady(false);
        setPremiumReady(providerPremiumReady);
        try {
          const readinessResponse = await fetch("/api/checkout", { cache: "no-store" });
          const readinessData = await readinessResponse.json().catch(() => ({}));
          setStripeConfigured(readinessResponse.ok && readinessData.stripeConfigured === true);
          const stripeReady = readinessResponse.ok && readinessData.ready === true;
          setStripePremiumReady(stripeReady);
          setPremiumReady(providerPremiumReady || stripeReady);
        } catch {
          setStripePremiumReady(false);
          setPremiumReady(providerPremiumReady);
        }
        setMessage(data.error || "La biblioteca Premium aún no está lista para Stripe.");
        return;
      }
      if (!response.ok || !data.url) {
        setMessage(data.error || "No se pudo iniciar el pago con Stripe. Inténtalo de nuevo más tarde.");
        return;
      }
      window.location.assign(data.url);
    } catch {
      setMessage("No pudimos conectar con Stripe. Comprueba tu conexión e inténtalo de nuevo.");
    } finally {
      setBusy(false);
    }
  }, [providerPremiumReady]);

  const checkout = useCallback(async () => {
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch("/api/mercadopago/checkout", { method: "POST" });
      const data = await response.json().catch(() => ({}));
      if (response.status === 401) {
        setMessage("Para continuar, inicia sesión o crea tu cuenta. Te devolveremos automáticamente al pago.");
        return;
      }
      if (response.status === 409 && data.code === "PREMIUM_LIBRARY_NOT_READY") {
        setProviderPremiumReady(false);
        setPremiumReady(stripePremiumReady);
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
  }, [stripePremiumReady]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setReturnedFromLogin(params.get("checkout") === "1");
  }, []);

  const checkReadiness = useCallback(async () => {
    const requestId = ++readinessRequestId.current;
    setCheckingPremium(true);
    setReadinessError("");
    try {
      const [mercadoPagoResponse, stripeResponse] = await Promise.all([
        fetch("/api/mercadopago/checkout", { cache: "no-store" }).catch(() => null),
        fetch("/api/checkout", { cache: "no-store" }).catch(() => null),
      ]);
      const [mercadoPagoData, stripeData] = await Promise.all([
        mercadoPagoResponse ? mercadoPagoResponse.json().catch(() => null) : Promise.resolve(null),
        stripeResponse ? stripeResponse.json().catch(() => null) : Promise.resolve(null),
      ]);
      if (!mercadoPagoResponse && !stripeResponse) {
        throw new Error("No se pudo comprobar la membresía.");
      }
      if (readinessRequestId.current !== requestId) return;

      // A 200 response is not enough: an HTML error page or malformed JSON
      // must not be presented as a valid (but merely unconfigured) provider.
      const mercadoPagoPayloadValid = Boolean(
        mercadoPagoResponse?.ok
        && mercadoPagoData
        && typeof mercadoPagoData.ready === "boolean"
        && typeof mercadoPagoData.providerConfigured === "boolean"
        && typeof mercadoPagoData.catalogReady === "boolean"
      );
      const stripePayloadValid = Boolean(
        stripeResponse?.ok
        && stripeData
        && typeof stripeData.ready === "boolean"
        && typeof stripeData.stripeConfigured === "boolean"
      );
      const mercadoPagoReady = Boolean(mercadoPagoPayloadValid && mercadoPagoData.catalogReady === true);
      const stripeReady = Boolean(stripePayloadValid && stripeData.ready === true);
      setProviderPremiumReady(mercadoPagoReady);
      setStripePremiumReady(stripeReady);
      setPremiumReady(mercadoPagoReady || stripeReady);
      setProviderConfigured(Boolean(mercadoPagoPayloadValid && mercadoPagoData.providerConfigured === true));
      setStripeConfigured(Boolean(stripePayloadValid && stripeData.stripeConfigured === true));

      const failedChecks = [
        !mercadoPagoPayloadValid ? "Mercado Pago" : "",
        !stripePayloadValid ? "Stripe" : "",
      ].filter(Boolean);
      if (failedChecks.length > 0) {
        setReadinessError(
          "No pudimos validar la respuesta de " + failedChecks.join(" y ")
          + ". La comprobación no se considera exitosa; vuelve a intentarlo.",
        );
      }
    } catch {
      if (readinessRequestId.current !== requestId) return;
      setPremiumReady(false);
      setProviderConfigured(false);
      setProviderPremiumReady(false);
      setStripeConfigured(false);
      setStripePremiumReady(false);
      setReadinessError("No pudimos comprobar la conexión de pagos y el catálogo. Comprueba tu conexión e inténtalo de nuevo.");
    } finally {
      if (readinessRequestId.current === requestId) {
        setCheckingPremium(false);
      }
    }
  }, []);

  useEffect(() => {
    void checkReadiness();
    return () => {
      readinessRequestId.current += 1;
    };
  }, [checkReadiness]);

  return (
    <main className="section">
      <Link href="/">← NOIR VAULT</Link>
      <small>SUSCRIPCIÓN</small>
      <h1>NOIR PREMIUM</h1>
      <p>Una membresía mensual para acompañar la biblioteca curada de NOIR VAULT.</p>
      <div className="membershipPrice">
        <strong>$20.000</strong>
        <span>COP / MES · PRECIO PREVISTO</span>
      </div>
      {returnedFromLogin && (
        <p role="status" aria-live="polite" style={{ maxWidth: 520, marginTop: 18 }}>
          Tu sesión está iniciada. No abriremos un pago automáticamente: pulsa “SUSCRIBIRME” solo cuando decidas continuar.
        </p>
      )}
      <p role="status" aria-live="polite" style={{ maxWidth: 560, marginTop: 18 }}>
        {checkingPremium ? "Comprobando la conexión de pagos y el catálogo exclusivo…" : readinessError
          ? readinessError
          : !providerConfigured && !stripeConfigured
            ? "Los proveedores de pago todavía no están conectados con credenciales de prueba. No se acepta ningún cobro."
            : premiumReady
              ? "Hay contenido exclusivo con fuente y derechos comerciales verificados. El pago seguirá en modo de prueba."
              : "La membresía todavía no está a la venta: primero deben publicarse títulos exclusivos con reproducción y derechos comerciales verificados."}
      </p>
      {readinessError && (
        <button className="btn" type="button" onClick={checkReadiness} disabled={checkingPremium}>
          {checkingPremium ? "COMPROBANDO…" : "VOLVER A COMPROBAR"}
        </button>
      )}
      <button className="btn" onClick={checkout} disabled={busy || checkingPremium || !providerConfigured || !providerPremiumReady}>
        {busy ? "CONECTANDO CON MERCADO PAGO…" : checkingPremium ? "COMPROBANDO…" : !providerConfigured ? "MERCADO PAGO NO DISPONIBLE" : providerPremiumReady ? "SUSCRIBIRME CON MERCADO PAGO" : "MEMBRESÍA EN PREPARACIÓN"}
      </button>
      {stripeConfigured && (
        <button className="btn" onClick={checkoutStripe} disabled={busy || checkingPremium || !stripePremiumReady} style={{ marginTop: 12 }}>
          {busy ? "CONECTANDO CON STRIPE…" : checkingPremium ? "COMPROBANDO…" : stripePremiumReady ? "SUSCRIBIRME CON STRIPE (PRUEBA)" : "MEMBRESÍA EN PREPARACIÓN"}
        </button>
      )}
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
        Mercado Pago y Stripe solo pueden iniciar pagos con credenciales de prueba desde NOIR VAULT. No se permiten cobros reales. La membresía solo se habilitará cuando se configuren y validen las notificaciones del proveedor correspondiente y exista contenido con derechos comerciales verificados.
      </p>
    </main>
  );
}
