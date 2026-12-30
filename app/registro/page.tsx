"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createBrowserClient } from "@supabase/ssr";
import { getSafeNext } from "@/lib/supabase/safe-redirect";
import { buildAuthCallbackUrl } from "@/lib/supabase/auth-callback-url";
import { getAuthEmailSendErrorMessage, SUPABASE_BUILT_IN_SMTP_NOTICE } from "@/lib/supabase/auth-email-error";
import { getPasswordPolicyError, PASSWORD_MIN_LENGTH } from "@/lib/password-policy";

type Notice = { kind: "error" | "success"; text: string } | null;

export default function Register() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState<Notice>(null);
  const [busy, setBusy] = useState(false);
  const [nextPath, setNextPath] = useState("/cuenta");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const requestedNext = params.get("next");
    const safeNext = getSafeNext(requestedNext, window.location.origin);
    setNextPath(safeNext);
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;

    const passwordPolicyError = getPasswordPolicyError(password);
    if (passwordPolicyError) {
      setMessage({ kind: "error", text: passwordPolicyError });
      return;
    }

    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!url || !key) {
      setMessage({ kind: "error", text: "No se encuentra la configuración pública de Supabase. El registro no puede completarse todavía." });
      return;
    }

    setBusy(true);
    setMessage(null);
    try {
      const params = new URLSearchParams(window.location.search);
      const requestedNext = params.get("next");
      const safeNext = getSafeNext(requestedNext, window.location.origin);
      // Keep confirmation on the deployment where the signup was initiated.
      const callbackUrl = buildAuthCallbackUrl(window.location.origin, safeNext, process.env.NEXT_PUBLIC_SITE_URL);

      const supabase = createBrowserClient(url, key);
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          emailRedirectTo: callbackUrl.toString(),
        },
      });

      if (error) {
        const detail = error.message.toLowerCase();
        const friendly = detail.includes("password")
          ? "La contraseña no cumple los requisitos de seguridad. Usa al menos 12 caracteres con mayúscula, minúscula, número y símbolo permitido."
          : getAuthEmailSendErrorMessage(error, error.message);
        setMessage({ kind: "error", text: friendly });
        return;
      }

      if (data.session) {
        router.replace(safeNext);
        router.refresh();
        return;
      }

      setMessage({
        kind: "success",
        text: "Solicitud recibida. Revisa tu correo y abre el enlace de confirmación para activar tu cuenta. Después volverás automáticamente a NOIR VAULT.",
      });
    } catch {
      setMessage({ kind: "error", text: "No pudimos conectar con el servicio de registro. Revisa tu conexión e inténtalo otra vez." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="section" style={{ maxWidth: 560, minHeight: "75vh", margin: "0 auto", paddingTop: 56, paddingBottom: 72 }}>
      <Link href="/" style={{ color: "#c7a675", letterSpacing: 2, fontSize: 12 }}>← NOIR VAULT</Link>
      <div style={{ marginTop: 42, padding: "clamp(24px,5vw,42px)", border: "1px solid #39332a", borderRadius: 16, background: "linear-gradient(145deg,#171917,#0c0e0d)" }}>
        <small style={{ color: "#c7a675", letterSpacing: 3 }}>NOIR VAULT MEMBERSHIP</small>
        <h1 style={{ fontSize: "clamp(30px,7vw,44px)", lineHeight: 1.08, margin: "15px 0" }}>Entra a un mundo <em>de historias.</em></h1>
        <p style={{ color: "#aaa", lineHeight: 1.7, marginBottom: 26 }}>Crea tu cuenta para guardar tu actividad y seguir explorando el catálogo desde cualquier dispositivo.</p>
        <form onSubmit={submit} style={{ display: "grid", gap: 14 }}>
          <label style={{ display: "grid", gap: 7, color: "#c8c3b8", fontSize: 12 }}>
            CORREO ELECTRÓNICO
            <input type="email" autoComplete="email" required value={email} onChange={event => setEmail(event.target.value)} placeholder="tu@correo.com" style={{ width: "100%", padding: 14, border: "1px solid #4b463b", borderRadius: 8, background: "#080909", color: "#f3efe7" }} />
          </label>
          <label style={{ display: "grid", gap: 7, color: "#c8c3b8", fontSize: 12 }}>
            CONTRASEÑA
            <input type="password" autoComplete="new-password" required minLength={PASSWORD_MIN_LENGTH} aria-describedby="password-hint" value={password} onChange={event => setPassword(event.target.value)} placeholder="12+ caracteres, mayúscula, número y símbolo" style={{ width: "100%", padding: 14, border: "1px solid #4b463b", borderRadius: 8, background: "#080909", color: "#f3efe7" }} />
          </label>
          <small id="password-hint" style={{ color: "#8f8d85", lineHeight: 1.5 }}>Usa al menos 12 caracteres e incluye una mayúscula, una minúscula, un número y un símbolo permitido.</small>
          <small style={{ color: "#8f8d85", lineHeight: 1.5 }}>Te enviaremos un correo de confirmación. Abre el enlace para activar tu cuenta y volver a NOIR VAULT.</small>
          <p role="note" style={{ margin: 0, padding: "11px 13px", border: "1px solid #8c7248", borderRadius: 8, background: "#211d16", color: "#d8c6a4", fontSize: 12, lineHeight: 1.6 }}>{SUPABASE_BUILT_IN_SMTP_NOTICE}</p>
          {message && <p role={message.kind === "error" ? "alert" : "status"} style={{ margin: "4px 0", color: message.kind === "error" ? "#ffb0a8" : "#c7d9b2", lineHeight: 1.6 }}>{message.text}</p>}
          <button className="btn" type="submit" disabled={busy} style={{ width: "100%", minHeight: 48, opacity: busy ? .65 : 1 }}>{busy ? "CREANDO CUENTA…" : "CREAR MI CUENTA"}</button>
        </form>
        <p style={{ color: "#aaa", marginTop: 24 }}>¿Ya tienes una cuenta? <Link href={"/login?next=" + encodeURIComponent(nextPath)} style={{ color: "#e6cea9" }}>Iniciar sesión</Link></p>
      </div>
    </main>
  );
}
