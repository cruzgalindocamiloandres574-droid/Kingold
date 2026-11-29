"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";

export default function Plans() {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [returnedFromLogin, setReturnedFromLogin] = useState(false);
  const [premiumReady, setPremiumReady] = useState(false);
  const [providerConfigured, setProviderConfigured] = useState(false);
  const [checkingPremium, setCheckingPremium] = useState(true);
  const [readinessError, setReadinessError] = useState("");
  const readinessRequestId = useRef(0);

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

  const checkReadiness = useCallback(async () => {
    const requestId = ++readinessRequestId.current;
    setCheckingPremium(true);
    setReadinessError("");
    try {
      const response = await fetch("/api/mercadopago/checkout", { cache: "no-store" });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "No se pudo comprobar la membresía.");
      if (readinessRequestId.current !== requestId) return;
      setPremiumReady(data.catalogReady === true);
      setProviderConfigured(data.providerConfigured === true);
    } catch {
      if (readinessRequestId.current !== requestId) return;
      setPremiumReady(false);
      setProviderConfigured(false);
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
          : !providerConfigured
            ? "Mercado Pago aún no está conectado con credenciales de prueba. No se acepta ningún cobro."
            : premiumReady
              ? "Hay contenido exclusivo con fuente y derechos comerciales verificados. El pago seguirá en modo de prueba."
              : "La membresía todavía no está a la venta: primero deben publicarse títulos exclusivos con reproducción y derechos comerciales verificados."}
      </p>
      {readinessError && (
        <button className="btn" type="button" onClick={checkReadiness} disabled={checkingPremium}>
          {checkingPremium ? "COMPROBANDO…" : "VOLVER A COMPROBAR"}
        </button>
      )}
      <button className="btn" onClick={checkout} disabled={busy || checkingPremium || !providerConfigured || !premiumReady}>
        {busy ? "CONECTANDO CON MERCADO PAGO…" : checkingPremium ? "COMPROBANDO…" : !providerConfigured ? "PAGOS EN PREPARACIÓN" : premiumReady ? "SUSCRIBIRME CON MERCADO PAGO" : "MEMBRESÍA EN PREPARACIÓN"}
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
        Mercado Pago está previsto en modo de prueba. No se permiten cobros reales desde NOIR VAULT. La membresía solo se habilitará cuando se configuren credenciales de prueba, se validen las notificaciones y exista contenido con derechos comerciales verificados.
      </p>
    </main>
  );
}
