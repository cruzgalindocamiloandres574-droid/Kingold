import { NextRequest } from "next/server";
import { handleSupabaseAuthCallback } from "@/lib/supabase/auth-callback";

// Supports both Supabase's PKCE ConfirmationURL redirect (?code=...)
// and custom email templates that redirect with ?token_hash=...&type=email.
export async function GET(request: NextRequest) {
  return handleSupabaseAuthCallback(request);
}
