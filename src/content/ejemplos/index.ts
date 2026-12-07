import { EL_ULTIMO_TRANVIA } from "./el-ultimo-tranvia";
import { MAREA_BAJA } from "./marea-baja";
import type { ProyectoEjemplo } from "./tipos";

/** Proyectos de ejemplo, en el orden en que salen en el inicio. El primero es el de `/demo`. */
export const EJEMPLOS: ProyectoEjemplo[] = [MAREA_BAJA, EL_ULTIMO_TRANVIA];

export const RUTA_EJEMPLOS = "/proyectos/ejemplo";

export const rutaEjemplo = (slug: string) => `${RUTA_EJEMPLOS}/${slug}`;

export function ejemploPorSlug(slug: string): ProyectoEjemplo | undefined {
  return EJEMPLOS.find((e) => e.slug === slug);
}
