import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { consultas, type Consultas } from "@/components/proyecto/datos-ejemplo";
import { ejemploPorSlug } from "@/content/ejemplos";

type Params = Promise<{ slug: string }>;

/** Consultas del ejemplo de la URL; si el slug no es de ningún ejemplo, 404. */
export async function ejemploDe(params: Params): Promise<Consultas> {
  const { slug } = await params;
  if (!ejemploPorSlug(slug)) notFound();
  return consultas(slug);
}

/** Título de la pestaña: "<proyecto> · <sección>". */
export async function tituloDe(params: Params, seccion: string): Promise<Metadata> {
  const { slug } = await params;
  const titulo = ejemploPorSlug(slug)?.analisis.title ?? "Proyecto de ejemplo";
  return { title: `${titulo} · ${seccion}` };
}
