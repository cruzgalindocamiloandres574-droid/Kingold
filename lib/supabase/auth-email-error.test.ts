import assert from "node:assert/strict";
import test from "node:test";
import { getAuthEmailSendErrorMessage, SUPABASE_BUILT_IN_SMTP_NOTICE } from "./auth-email-error.ts";

test("explains that the built-in SMTP only accepts organization team addresses", () => {
  const message = getAuthEmailSendErrorMessage({
    code: "email_address_not_authorized",
    message: "Email address not authorized",
  });
  assert.match(message, /miembros de la organización/);
  assert.match(message, /SMTP propio/);
});

test("explains the built-in SMTP project-wide hourly limit", () => {
  const message = getAuthEmailSendErrorMessage({
    code: "over_email_send_rate_limit",
    message: "Email rate limit exceeded",
  });
  assert.match(message, /2 mensajes por hora/);
  assert.match(message, /solo para pruebas/);
});

test("recognizes legacy message-only rate-limit responses", () => {
  const message = getAuthEmailSendErrorMessage(new Error("Too many requests"));
  assert.match(message, /2 mensajes por hora/);
});

test("preserves other provider messages or a safe fallback", () => {
  assert.equal(
    getAuthEmailSendErrorMessage({ message: "SMTP unavailable" }, "Inténtalo más tarde."),
    "Inténtalo más tarde.",
  );
  assert.equal(
    getAuthEmailSendErrorMessage(null),
    "No se pudo enviar el correo de autenticación.",
  );
});

test("publishes a clear pre-submit notice for restricted staging SMTP", () => {
  assert.match(SUPABASE_BUILT_IN_SMTP_NOTICE, /miembros del equipo/);
  assert.match(SUPABASE_BUILT_IN_SMTP_NOTICE, /2 correos por hora/);
  assert.match(SUPABASE_BUILT_IN_SMTP_NOTICE, /registro público se habilitará/);
});
