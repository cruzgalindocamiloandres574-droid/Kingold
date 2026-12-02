"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { getSafeNext } from "@/lib/supabase/safe-redirect";

type Confirmation = {
  tokenHash: string;
  type: "signup" | "invite" | "email";
  next: string;
} | null;

export default function ConfirmarCorreoPage() {
  const [confirmation, setConfirmation] = useState<Confirmation>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const initialized = useRef(false);

  useEffect(() => {
    if (initialized.current) return;
    initialized.current = true;
    const params = new URLSearchParams(window.location.search);
    const tokenHash = params.get("token_hash") || "";
    const type = params.get("type") || "";
    const allowed = type === "signup" || type === "invite" || type === "email";
    if (tokenHash && allowed) {
      setConfirmation({
        tokenHash,
        type,
        next: getSafeNext(params.get("next"), window.location.origin),
      });
    } else {
      setError("El enlace de confirmación no es válido o está incompleto.");
    }

    // Keep the one-time token in memory only, not in browser history or the address bar.
    window.history.replaceState({}, "", "/confirmar-correo");
  }, []);

  async function confirmEmail() {
    if (!confirmation || busy) return;
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/auth/confirm", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        cache: "no-store",
        body: JSON.stringify({
          token_hash: confirmation.tokenHash,
          type: confirmation.type,
        }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || result.confirmed !== true) {
        setError(result.error || "No pudimos confirmar el correo. Solicita un enlace nuevo.");
        return;
      }

      const loginUrl = new URL("/login", window.location.origin);
      loginUrl.searchParams.set("confirmed", "1");
      if (confirmation.next !== "/cuenta") loginUrl.searchParams.set("next", confirmation.next);
      window.location.assign(loginUrl.toString());
    } catch {
      setError("No pudimos conectar con el servicio de confirmación. Comprueba tu conexión e inténtalo de nuevo.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="section" style={{ maxWidth: 560, minHeight: "75vh", margin: "0 auto", paddingTop: 56, paddingBottom: 72 }}>
      <Link href="/" style={{ color: "#c7a675", letterSpacing: 2, fontSize: 12 }}>← NOIR VAULT</Link>
      <div style={{ marginTop: 42, padding: "clamp(24px,5vw,42px)", border: "1px solid #39332a", borderRadius: 16, background: "linear-gradient(145deg,#171917,#0c0e0d)" }}>
        <small style={{ color: "#c7a675", letterSpacing: 3 }}>NOIR VAULT MEMBERSHIP</small>
        <h1 style={{ fontSize: "clamp(30px,7vw,44px)", lineHeight: 1.08, margin: "15px 0" }}>Confirma tu <em>correo.</em></h1>
        <p style={{ color: "#aaa", lineHeight: 1.7, marginBottom: 26 }}>
          Pulsa el botón para activar tu cuenta. Después podrás iniciar sesión con tu correo y contraseña.
          La confirmación no cambiará ninguna sesión que ya esté abierta en este navegador.
        </p>
        {error && <p role="alert" style={{ color: "#ffb0a8", lineHeight: 1.6 }}>{error}</p>}
        <button className="btn" type="button" onClick={confirmEmail} disabled={!confirmation || busy} style={{ width: "100%", minHeight: 48, opacity: busy || !confirmation ? .65 : 1 }}>
          {busy ? "CONFIRMANDO…" : "CONFIRMAR CORREO"}
        </button>
        <p style={{ color: "#aaa", marginTop: 24 }}>
          ¿Tienes problemas con el enlace? <Link href="/registro" style={{ color: "#e6cea9" }}>Solicitar otro</Link>
          {" · "}
          <Link href="/login" style={{ color: "#e6cea9" }}>Iniciar sesión</Link>
        </p>
      </div>
    </main>
  );
}
