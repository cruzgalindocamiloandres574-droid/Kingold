export const SUPABASE_BUILT_IN_SMTP_NOTICE =
  "AVISO DE PRUEBAS: el correo integrado de Supabase solo envía a direcciones de miembros del equipo de la organización y tiene un límite compartido de 2 correos por hora. Si tu dirección no pertenece al equipo, no recibirás el enlace. El registro público se habilitará cuando exista un proveedor de correo propio.";

/**
 * Turn Supabase's built-in SMTP restrictions into actionable Spanish guidance.
 * These messages are for the Free-tier, default-email-provider test setup.
 */
export function getAuthEmailSendErrorMessage(
  error: unknown,
  fallbackMessage = "No se pudo enviar el correo de autenticación.",
): string {
  const record = error !== null && typeof error === "object"
    ? error as Record<string, unknown>
    : {};
  const code = typeof record.code === "string" ? record.code.toLowerCase() : "";
  const message = typeof record.message === "string" ? record.message.toLowerCase() : "";

  if (
    code === "email_address_not_authorized"
    || message.includes("email address not authorized")
    || message.includes("email_address_not_authorized")
  ) {
    return "El correo de prueba no pertenece a un miembro del equipo de Supabase. El SMTP gratuito solo envía a direcciones de miembros de la organización. Para pruebas, usa una dirección autorizada; para registros públicos se necesitará un SMTP propio.";
  }

  if (
    code === "over_email_send_rate_limit"
    || message.includes("email rate limit exceeded")
    || message.includes("too many requests")
  ) {
    return "Se alcanzó el límite del correo gratuito de Supabase: actualmente 2 mensajes por hora para todo el proyecto. Espera antes de reintentar. Este servicio es solo para pruebas, no para registros públicos.";
  }

  return fallbackMessage;
}
