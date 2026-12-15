import type { NeedCategory, StoredNeed } from "@/application/necesidades";
import { scheduleOf } from "@/application/plan";
import { analysisOf, type StoredProject } from "@/application/proyectos";
import type { PlanDay } from "@/domain/plan";
import type { Departamento, Necesidad, ProyectoEjemplo } from "@/content/ejemplos/tipos";

/** Cada categoría de la tabla `needs` con el departamento (y su color) de las pantallas. */
export const DEPARTAMENTO_DE: Record<NeedCategory, Departamento> = {
  attrezzo: "attrezzo",
  vestuario: "vestuario",
  maquillaje: "maquillaje",
  vehiculos: "vehiculos",
  animales: "animales",
  figuracion: "figuracion",
  efectos: "efectos",
  sonido: "sonido",
  iluminacion: "efectos",
  equipo: "equipo",
};

/** Nombre de cada categoría en el formulario para añadir una necesidad. */
export const NOMBRE_CATEGORIA: Record<NeedCategory, string> = {
  attrezzo: "Attrezzo",
  vestuario: "Vestuario",
  maquillaje: "Maquillaje y peluquería",
  vehiculos: "Vehículos",
  animales: "Animales",
  figuracion: "Figuración",
  efectos: "Efectos especiales",
  sonido: "Sonido",
  iluminacion: "Iluminación",
  equipo: "Equipo especial",
};

/** Una necesidad guardada con la forma de las pantallas. Las sugeridas aceptadas salen de las reglas (RF-04). */
function necesidadDe(n: StoredNeed): Necesidad {
  return {
    id: n.id,
    escenaId: n.sceneId,
    departamento: DEPARTAMENTO_DE[n.category],
    texto: n.description,
    origen: n.origin === "sugerida" ? "regla" : "guion",
    ...(n.sourceQuote ? { cita: n.sourceQuote } : {}),
    estado: n.status === "conseguida" ? "conseguido" : "pendiente",
  };
}

/**
 * Un proyecto guardado con la misma forma que los ejemplos, para que use las mismas pantallas
 * (ADR-011, ADR-014). El desglose y el plan se recalculan con el dominio y las necesidades salen de la
 * base de datos (ADR-016) y el plan, si se ha guardado, es el del organizador (ADR-020). Los sitios reales los lee y edita su pantalla (ADR-019). Lo que todavía no se
 * guarda (reparto, equipo, fechas, storyboard y presupuesto) queda vacío, y cada pantalla explica por qué en lugar de inventarlo.
 */
export function espacioDeProyecto(
  proyecto: StoredProject,
  necesidades: readonly StoredNeed[] = [],
  plan?: readonly PlanDay[],
): ProyectoEjemplo {
  const analisis = analysisOf(proyecto);
  return {
    slug: proyecto.id,
    formato: "",
    resumen: "",
    guion: "",
    // Con plan guardado, las jornadas son las suyas: el desglose por jornada y las hojas lo siguen (RF-08)
    analisis: plan ? { ...analisis, schedule: scheduleOf(proyecto, plan) } : analisis,
    // Las sugerencias descartadas no cuentan (RF-04, ADR-017)
    necesidades: necesidades.filter((n) => n.accepted).map(necesidadDe),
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
