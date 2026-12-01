import { NextRequest } from "next/server";
import {
  handleSupabaseAuthCallback,
  handleSupabaseEmailConfirmation,
} from "@/lib/supabase/auth-callback";

// PKCE code redirects are verifier-bound. token_hash redirects only show the
// confirmation screen; the one-time token is consumed by an explicit POST.
export async function GET(request: NextRequest) {
  return handleSupabaseAuthCallback(request);
}

export async function POST(request: NextRequest) {
  const origin = request.headers.get("origin");
  if (!origin || origin !== request.nextUrl.origin) {
    return Response.json(
      { error: "La solicitud de confirmación debe proceder de NOIR VAULT." },
      { status: 403, headers: { "Cache-Control": "private, no-store" } },
    );
  }
  if (!request.headers.get("content-type")?.toLowerCase().includes("application/json")) {
    return Response.json(
      { error: "El formato de confirmación no es válido." },
      { status: 415, headers: { "Cache-Control": "private, no-store" } },
    );
  }
  return handleSupabaseEmailConfirmation(request);
}
