import { analyzeScript } from "@/application/analizar-guion";
import { GUION_TRANVIA } from "./guion";

/**
 * Opciones del plan: un corto de dos páginas con el tranvía y las cocheras prestados por la empresa,
 * así que jornadas cortas (dos páginas) y como mucho dos sitios por jornada.
 */
export const OPCIONES = { eighthsPerDay: 16, maxLocationsPerDay: 2 } as const;

/** Se calcula al construir la página, con el código del dominio: sin IA ni base de datos. */
export const ANALISIS = analyzeScript(GUION_TRANVIA, OPCIONES);
