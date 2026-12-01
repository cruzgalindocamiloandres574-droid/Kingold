import { createClient as createSupabaseClient, type EmailOtpType } from "@supabase/supabase-js";
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getSafeNext } from "@/lib/supabase/safe-redirect";

// Email confirmation token hashes must never replace the receiving browser's
// current session. Password reset and magic-link login use the PKCE code flow.
const EMAIL_CONFIRMATION_OTP_TYPES = new Set<EmailOtpType>([
  "signup",
  "invite",
  "email",
]);

function authRedirect(destination: URL): NextResponse {
  const response = NextResponse.redirect(destination);
  response.headers.set("Cache-Control", "private, no-store, max-age=0");
  response.headers.set("Pragma", "no-cache");
  response.headers.set("Expires", "0");
  return response;
}

export async function handleSupabaseAuthCallback(request: NextRequest) {
  const requestUrl = new URL(request.url);
  const safeNext = getSafeNext(requestUrl.searchParams.get("next"), requestUrl.origin);
  const supabase = await createClient();

  // PKCE redirects arrive with ?code=... (the default ConfirmationURL flow).
  const code = requestUrl.searchParams.get("code");
  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      return authRedirect(new URL(safeNext, requestUrl.origin));
    }
  }

  // Do not consume token_hash during GET: email security scanners may prefetch
  // links. Send the user to a confirmation screen; the token is verified only
  // after an explicit same-origin POST from that screen.
  const tokenHash = requestUrl.searchParams.get("token_hash");
  const requestedType = requestUrl.searchParams.get("type");
  if (
    tokenHash
    && requestedType
    && EMAIL_CONFIRMATION_OTP_TYPES.has(requestedType as EmailOtpType)
  ) {
    const confirmationUrl = new URL("/confirmar-correo", requestUrl.origin);
    confirmationUrl.searchParams.set("token_hash", tokenHash);
    confirmationUrl.searchParams.set("type", requestedType);
    confirmationUrl.searchParams.set("next", safeNext);
    return authRedirect(confirmationUrl);
  }

  const loginUrl = new URL("/login", requestUrl.origin);
  loginUrl.searchParams.set("error", "auth");
  if (safeNext !== "/cuenta") loginUrl.searchParams.set("next", safeNext);
  return authRedirect(loginUrl);
}


export async function handleSupabaseEmailConfirmation(request: NextRequest) {
  const requestUrl = new URL(request.url);
  const noStore = { "Cache-Control": "private, no-store, max-age=0", "Pragma": "no-cache" };
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "La solicitud de confirmación no es válida." }, { status: 400, headers: noStore });
  }

  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "La solicitud de confirmación no es válida." }, { status: 400, headers: noStore });
  }
  const values = body as Record<string, unknown>;
  const tokenHash = typeof values.token_hash === "string" ? values.token_hash.trim() : "";
  const requestedType = typeof values.type === "string" ? values.type : "";
  if (!tokenHash || !EMAIL_CONFIRMATION_OTP_TYPES.has(requestedType as EmailOtpType)) {
    return NextResponse.json({ error: "El enlace de confirmación no es válido." }, { status: 400, headers: noStore });
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!supabaseUrl || !supabaseAnonKey) {
    return NextResponse.json({ error: "La confirmación de correo no está configurada." }, { status: 503, headers: noStore });
  }

  try {
    const confirmationClient = createSupabaseClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
        detectSessionInUrl: false,
      },
    });
    const { error } = await confirmationClient.auth.verifyOtp({
      token_hash: tokenHash,
      type: requestedType as EmailOtpType,
    });
    if (error) {
      return NextResponse.json({ error: "El enlace venció o ya fue utilizado. Solicita uno nuevo desde el registro." }, { status: 400, headers: noStore });
    }

    return NextResponse.json({ confirmed: true }, { headers: noStore });
  } catch {
    return NextResponse.json({ error: "No pudimos confirmar el correo. Inténtalo de nuevo." }, { status: 503, headers: noStore });
  }
}
