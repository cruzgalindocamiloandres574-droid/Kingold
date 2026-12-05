import { createClient } from "@/lib/supabase/server";
import { isSameOriginWrite } from "@/lib/same-origin-write";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  const privateHeaders = { "Cache-Control": "private, no-store" };

  // Logout changes the cookie-backed session. Do not let a third-party page
  // force a signed-in visitor to sign out with an ambient browser request.
  if (!isSameOriginWrite(request.headers.get("origin"), request.url)) {
    return NextResponse.json(
      { error: "La solicitud de cierre de sesión debe proceder de NOIR VAULT." },
      { status: 403, headers: privateHeaders },
    );
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signOut();

  if (error) {
    return NextResponse.json(
      { error: "No se pudo cerrar la sesión. Inténtalo de nuevo." },
      { status: 503, headers: privateHeaders },
    );
  }

  const response = NextResponse.redirect(new URL("/login", request.url), { status: 303 });
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}
