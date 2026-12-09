import { analysisOf, type StoredProject } from "@/application/proyectos";
import type { ProyectoEjemplo } from "@/content/ejemplos/tipos";

/**
 * Un proyecto guardado con la misma forma que los ejemplos, para que use las mismas pantallas
 * (ADR-011, ADR-014). El desglose y el plan se recalculan con el dominio; lo que todavía no se
 * guarda en la base de datos (necesidades, reparto, equipo, sitios reales, fechas, storyboard y
 * presupuesto) queda vacío, y cada pantalla explica por qué en lugar de inventarlo.
 */
export function espacioDeProyecto(proyecto: StoredProject): ProyectoEjemplo {
  return {
    slug: proyecto.id,
    formato: "",
    resumen: "",
    guion: "",
    analisis: analysisOf(proyecto),
    necesidades: [],
    reparto: [],
    apariciones: {},
    equipo: [],
    sitios: [],
    jornadas: [],
    ordenAyudante: {},
    avisosGuion: [],
    storyboard: [],
    personajes: {},
    vinetas: { proveedor: null, vinetas: {} },
    presupuesto: { capitulos: [], imprevistos: 0 },
  };
}
