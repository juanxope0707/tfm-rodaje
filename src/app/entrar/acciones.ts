"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { supabaseServidor } from "@/infrastructure/supabase/servidor";

export type EstadoAcceso = { error?: string; aviso?: string; email?: string };

const Credenciales = z.object({
  email: z.string().trim().toLowerCase().email("Escribe un correo válido"),
  password: z.string().min(8, "La contraseña necesita al menos 8 caracteres").max(72),
  siguiente: z.string().optional(),
});

/** Solo se vuelve a rutas propias: evita que ?siguiente= lleve a otra web (redirección abierta). */
function destinoSeguro(siguiente?: string): string {
  return siguiente && siguiente.startsWith("/") && !siguiente.startsWith("//") ? siguiente : "/";
}

function leer(formData: FormData) {
  return Credenciales.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
    siguiente: formData.get("siguiente") ?? undefined,
  });
}

export async function entrar(_: EstadoAcceso, formData: FormData): Promise<EstadoAcceso> {
  const datos = leer(formData);
  const email = String(formData.get("email") ?? "");
  if (!datos.success) return { error: datos.error.issues[0].message, email };

  const supabase = await supabaseServidor();
  const { error } = await supabase.auth.signInWithPassword({
    email: datos.data.email,
    password: datos.data.password,
  });
  if (error) {
    // Mismo mensaje para correo inexistente y contraseña mala: no se revela qué cuentas existen
    const sinConfirmar = error.code === "email_not_confirmed";
    return {
      error: sinConfirmar
        ? "Tienes que confirmar el correo antes de entrar. Busca el mensaje de Supabase en tu bandeja."
        : "El correo o la contraseña no son correctos.",
      email,
    };
  }
  redirect(destinoSeguro(datos.data.siguiente));
}

export async function registrarse(_: EstadoAcceso, formData: FormData): Promise<EstadoAcceso> {
  const datos = leer(formData);
  const email = String(formData.get("email") ?? "");
  if (!datos.success) return { error: datos.error.issues[0].message, email };

  const origen = (await headers()).get("origin") ?? "";
  const supabase = await supabaseServidor();
  const { data, error } = await supabase.auth.signUp({
    email: datos.data.email,
    password: datos.data.password,
    options: { emailRedirectTo: `${origen}/auth/confirmar` },
  });
  if (error) {
    return {
      error:
        error.code === "weak_password"
          ? "Esa contraseña es demasiado fácil. Prueba con otra más larga."
          : "No se ha podido crear la cuenta. Inténtalo de nuevo en unos minutos.",
      email,
    };
  }
  // Si el proyecto no pide confirmar el correo, ya hay sesión
  if (data.session) redirect(destinoSeguro(datos.data.siguiente));
  return { aviso: "Te hemos mandado un correo para confirmar la cuenta. Ábrelo y vuelve aquí.", email };
}

export async function salir() {
  const supabase = await supabaseServidor();
  await supabase.auth.signOut();
  redirect("/");
}
