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

  // A token_hash is a bearer credential and is not bound to the browser that
  // opened the email. Verify signup/invite tokens with a stateless client so a
  // forwarded or previewed email link cannot replace the receiving browser's
  // existing session. The user signs in normally after confirmation.
  const tokenHash = requestUrl.searchParams.get("token_hash");
  const requestedType = requestUrl.searchParams.get("type");
  if (
    tokenHash
    && requestedType
    && EMAIL_CONFIRMATION_OTP_TYPES.has(requestedType as EmailOtpType)
  ) {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (supabaseUrl && supabaseAnonKey) {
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
      if (!error) {
        const loginUrl = new URL("/login", requestUrl.origin);
        loginUrl.searchParams.set("confirmed", "1");
        if (safeNext !== "/cuenta") loginUrl.searchParams.set("next", safeNext);
        return authRedirect(loginUrl);
      }
    }
  }

  const loginUrl = new URL("/login", requestUrl.origin);
  loginUrl.searchParams.set("error", "auth");
  if (safeNext !== "/cuenta") loginUrl.searchParams.set("next", safeNext);
  return authRedirect(loginUrl);
}
