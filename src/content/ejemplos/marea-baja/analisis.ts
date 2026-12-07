import { analyzeScript } from "@/application/analizar-guion";
import { GUION_MAREA_BAJA } from "./guion";

/**
 * Opciones del plan: un corto con mucha exterior, agua y menores, así que como mucho tres sitios
 * por jornada y un ritmo de tres páginas y media (28 octavos).
 */
export const OPCIONES = { eighthsPerDay: 28, maxLocationsPerDay: 3 } as const;

/** Se calcula al construir la página, con el código del dominio: sin IA ni base de datos. */
export const ANALISIS = analyzeScript(GUION_MAREA_BAJA, OPCIONES);
