import { analyzeScript } from "@/application/analizar-guion";
import { GUION_EJEMPLO } from "./guion-ejemplo";

/**
 * Opciones del ejemplo: un corto con mucha exterior, agua y menores, así que como mucho tres sitios
 * por jornada y un ritmo de tres páginas y media (28 octavos).
 */
export const OPCIONES_DEMO = { eighthsPerDay: 28, maxLocationsPerDay: 3 } as const;

/** Se calcula al construir la página, con el código del dominio: sin IA ni base de datos. */
export const DEMO = analyzeScript(GUION_EJEMPLO, OPCIONES_DEMO);
