import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { supabaseServidor } from "@/infrastructure/supabase/servidor";

/**
 * Vuelta de los enlaces que manda Supabase (confirmar la cuenta, entrar con enlace): cambia el código
 * (`code`) o el token del correo (`token_hash` + `type`) por una sesión.
 */
export async function GET(request: NextRequest) {
  const parametros = request.nextUrl.searchParams;
  const codigo = parametros.get("code");
  const tokenHash = parametros.get("token_hash");
  const tipo = parametros.get("type") as EmailOtpType | null;

  if (codigo || (tokenHash && tipo)) {
    const supabase = await supabaseServidor();
    const { error } = codigo
      ? await supabase.auth.exchangeCodeForSession(codigo)
      : await supabase.auth.verifyOtp({ token_hash: tokenHash!, type: tipo! });
    if (!error) return NextResponse.redirect(new URL("/", request.url));
  }
  return NextResponse.redirect(new URL("/entrar?error=enlace", request.url));
}
