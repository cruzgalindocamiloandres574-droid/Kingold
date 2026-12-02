import { createClient as createSupabaseClient, type EmailOtpType } from "@supabase/supabase-js";
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getSafeNext } from "@/lib/supabase/safe-redirect";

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
  response.headers.set("Referrer-Policy", "no-referrer");
  return response;
}

export async function handleSupabaseAuthCallback(request: NextRequest) {
  const requestUrl = new URL(request.url);
  const safeNext = getSafeNext(requestUrl.searchParams.get("next"), requestUrl.origin);
  const code = requestUrl.searchParams.get("code");

  // Password reset and PKCE confirmation links exchange their verifier-bound code.
  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      return authRedirect(new URL(safeNext, requestUrl.origin));
    }
  }

  // Do not consume a signup token_hash during GET. Mail security scanners often
  // prefetch links; the one-time token is consumed only after the user presses
  // the confirmation button, which sends a same-origin POST.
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
  loginUrl.searchParams.set("error", safeNext === "/restablecer" ? "auth" : "confirmation");
  if (safeNext !== "/cuenta") loginUrl.searchParams.set("next", safeNext);
  return authRedirect(loginUrl);
}

export async function handleSupabaseEmailConfirmation(request: NextRequest) {
  const noStore = {
    "Cache-Control": "private, no-store, max-age=0",
    Pragma: "no-cache",
  };
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "La solicitud de confirmación no es válida." },
      { status: 400, headers: noStore },
    );
  }

  if (!body || typeof body !== "object") {
    return NextResponse.json(
      { error: "La solicitud de confirmación no es válida." },
      { status: 400, headers: noStore },
    );
  }

  const values = body as Record<string, unknown>;
  const tokenHash = typeof values.token_hash === "string" ? values.token_hash.trim() : "";
  const requestedType = typeof values.type === "string" ? values.type : "";
  if (!tokenHash || !EMAIL_CONFIRMATION_OTP_TYPES.has(requestedType as EmailOtpType)) {
    return NextResponse.json(
      { error: "El enlace de confirmación no es válido." },
      { status: 400, headers: noStore },
    );
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!supabaseUrl || !supabaseAnonKey) {
    return NextResponse.json(
      { error: "La confirmación de correo no está configurada." },
      { status: 503, headers: noStore },
    );
  }

  try {
    // This isolated client verifies the email token without replacing the
    // current browser's Supabase session or persisting a new session cookie.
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
      return NextResponse.json(
        { error: "El enlace venció o ya fue utilizado. Solicita uno nuevo desde el registro." },
        { status: 400, headers: noStore },
      );
    }

    return NextResponse.json({ confirmed: true }, { headers: noStore });
  } catch {
    return NextResponse.json(
      { error: "No pudimos confirmar el correo. Inténtalo de nuevo." },
      { status: 503, headers: noStore },
    );
  }
}
