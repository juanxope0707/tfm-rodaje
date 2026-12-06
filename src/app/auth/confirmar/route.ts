import { NextResponse, type NextRequest } from "next/server";
import { supabaseServidor } from "@/infrastructure/supabase/servidor";

/** Vuelta del enlace de confirmación del correo: cambia el código por una sesión. */
export async function GET(request: NextRequest) {
  const codigo = request.nextUrl.searchParams.get("code");
  if (codigo) {
    const supabase = await supabaseServidor();
    const { error } = await supabase.auth.exchangeCodeForSession(codigo);
    if (!error) return NextResponse.redirect(new URL("/", request.url));
  }
  return NextResponse.redirect(new URL("/entrar?error=enlace", request.url));
}
