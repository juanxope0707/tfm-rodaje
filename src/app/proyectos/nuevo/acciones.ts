"use server";

import { redirect } from "next/navigation";
import { looksLikePdf, scriptFromPdf } from "@/application/guion-pdf";
import { createProjectFromScript } from "@/application/proyectos";
import { LectorPdfUnpdf } from "@/infrastructure/pdf/unpdf";
import { RepositorioProyectosSupabase } from "@/infrastructure/supabase/repositorio-proyectos";
import { usuarioActual } from "@/infrastructure/supabase/servidor";

export type EstadoNuevo = { error?: string };

const MAX_BYTES_FOUNTAIN = 1_000_000;
const FOUNTAIN = /\.(fountain|spmd|txt)$/i;
const PDF = /\.pdf$/i;

type Leido = { ok: true; source: string } | { ok: false; error: string };

/** RF-01: el tipo y el tamaño se comprueban antes de procesar; el contenido manda sobre la extensión. */
async function leerArchivo(archivo: File): Promise<Leido> {
  const bytes = new Uint8Array(await archivo.arrayBuffer());
  if (PDF.test(archivo.name) || looksLikePdf(bytes)) return scriptFromPdf(new LectorPdfUnpdf(), bytes);

  if (!FOUNTAIN.test(archivo.name)) {
    return { ok: false, error: "Ese tipo de archivo no se puede leer. Sube el guion en PDF o en Fountain (.fountain o .txt)." };
  }
  if (bytes.length > MAX_BYTES_FOUNTAIN) {
    return { ok: false, error: "El archivo pasa de 1 MB. Un corto en Fountain ocupa mucho menos." };
  }
  // Tiene que ser texto UTF-8 sin bytes binarios
  let source: string;
  try {
    source = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    source = "\u0000";
  }
  if (source.includes("\u0000")) return { ok: false, error: "El archivo no es texto. Exporta el guion en PDF o en Fountain." };
  return { ok: true, source };
}

export async function crearProyecto(_: EstadoNuevo, formData: FormData): Promise<EstadoNuevo> {
  // La sesión se comprueba aquí, junto a los datos: no basta con que el proxy la mirara antes
  if (!(await usuarioActual())) redirect("/entrar?siguiente=/proyectos/nuevo");

  const archivo = formData.get("archivo");
  let source = String(formData.get("texto") ?? "");
  let fileName = "guion-pegado.fountain";

  if (archivo instanceof File && archivo.size > 0) {
    const leido = await leerArchivo(archivo);
    if (!leido.ok) return { error: leido.error };
    source = leido.source;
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
