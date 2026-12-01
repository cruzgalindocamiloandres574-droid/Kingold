import type { EmailOtpType } from "@supabase/supabase-js";
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getSafeNext } from "@/lib/supabase/safe-redirect";

const EMAIL_OTP_TYPES = new Set<EmailOtpType>([
  "signup",
  "invite",
  "magiclink",
  "recovery",
  "email_change",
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

  // Custom Supabase email templates may send TokenHash directly.
  // Verify it server-side so the session is written to the SSR cookies.
  const tokenHash = requestUrl.searchParams.get("token_hash");
  const requestedType = requestUrl.searchParams.get("type");
  if (
    tokenHash
    && requestedType
    && EMAIL_OTP_TYPES.has(requestedType as EmailOtpType)
  ) {
    const { error } = await supabase.auth.verifyOtp({
      token_hash: tokenHash,
      type: requestedType as EmailOtpType,
    });
    if (!error) {
      return authRedirect(new URL(safeNext, requestUrl.origin));
    }
  }

  const loginUrl = new URL("/login", requestUrl.origin);
  loginUrl.searchParams.set("error", "auth");
  if (safeNext !== "/cuenta") loginUrl.searchParams.set("next", safeNext);
  return authRedirect(loginUrl);
}
