"use server";

import { redirect } from "next/navigation";
import { createProjectFromScript } from "@/application/proyectos";
import { RepositorioProyectosSupabase } from "@/infrastructure/supabase/repositorio-proyectos";
import { usuarioActual } from "@/infrastructure/supabase/servidor";

export type EstadoNuevo = { error?: string };

const MAX_BYTES = 1_000_000;
const EXTENSIONES = /\.(fountain|spmd|txt)$/i;

export async function crearProyecto(_: EstadoNuevo, formData: FormData): Promise<EstadoNuevo> {
  // La sesión se comprueba aquí, junto a los datos: no basta con que el proxy la mirara antes
  if (!(await usuarioActual())) redirect("/entrar?siguiente=/proyectos/nuevo");

  const archivo = formData.get("archivo");
  const pegado = String(formData.get("texto") ?? "");
  let source = pegado;
  let fileName = "guion-pegado.fountain";

  if (archivo instanceof File && archivo.size > 0) {
    if (archivo.size > MAX_BYTES) return { error: "El archivo pasa de 1 MB. Un corto en Fountain ocupa mucho menos." };
    if (!EXTENSIONES.test(archivo.name)) {
      return { error: "De momento solo se leen guiones en Fountain (.fountain o .txt). El PDF llegará más adelante." };
    }
    // Se mira el contenido, no solo la extensión: tiene que ser texto UTF-8 sin bytes binarios
    try {
      source = new TextDecoder("utf-8", { fatal: true }).decode(await archivo.arrayBuffer());
    } catch {
      source = "\u0000";
    }
    if (source.includes("\u0000")) return { error: "El archivo no es texto. Exporta el guion en Fountain." };
    fileName = archivo.name;
  }
  if (!source.trim()) return { error: "Elige un archivo o pega el texto del guion." };

  let resultado;
  try {
    resultado = await createProjectFromScript(new RepositorioProyectosSupabase(), {
      title: String(formData.get("titulo") ?? "") || undefined,
      fileName,
      source,
    });
  } catch {
    return { error: "No se ha podido guardar el proyecto. Inténtalo de nuevo en un momento." };
  }
  if (!resultado.ok) return { error: resultado.error };
  redirect(`/proyectos/${resultado.id}`);
}
