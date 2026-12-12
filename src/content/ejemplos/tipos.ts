import type { ScriptAnalysis } from "@/application/analizar-guion";
import type { Personaje } from "@/application/storyboard";

/**
 * Forma de un proyecto de ejemplo (prototipo, ADR-011). Lo que en un proyecto real sale de la IA
 * (necesidades sugeridas, apariciones, storyboard) o lo rellena el equipo (reparto, sitios reales,
 * fechas, costes) está escrito a mano sobre su guion. Nombres de personas y sitios inventados.
 */

export type Departamento =
  | "reparto"
  | "figuracion"
  | "especialistas"
  | "animales"
  | "vestuario"
  | "maquillaje"
  | "attrezzo"
  | "decorado"
  | "vehiculos"
  | "efectos"
  | "equipo"
  | "sonido";

/** Colores del desglose clásico: cada departamento se subraya con el suyo en el guion. */
export const DEPARTAMENTOS: Record<Departamento, { nombre: string; color: string }> = {
  reparto: { nombre: "Reparto", color: "#e5484d" },
  figuracion: { nombre: "Figuración", color: "#30a46c" },
  especialistas: { nombre: "Especialistas y seguridad", color: "#d6409f" },
  animales: { nombre: "Animales", color: "#86592d" },
  vestuario: { nombre: "Vestuario", color: "#f59e0b" },
  maquillaje: { nombre: "Maquillaje y peluquería", color: "#e93d82" },
  attrezzo: { nombre: "Attrezzo", color: "#8e4ec6" },
  decorado: { nombre: "Decorado", color: "#12a594" },
  vehiculos: { nombre: "Vehículos y barcos", color: "#f76b15" },
  efectos: { nombre: "Efectos e iluminación", color: "#0090ff" },
  equipo: { nombre: "Equipo especial", color: "#5b6b82" },
  sonido: { nombre: "Sonido y música", color: "#a18072" },
};

export type EstadoNecesidad = "pendiente" | "en-curso" | "conseguido";

export interface Necesidad {
  /** Solo en los proyectos guardados: identificador en la base de datos, para marcarla o borrarla. */
  id?: string;
  escenaId: string;
  departamento: Departamento;
  texto: string;
  /**
   * "guion": lo dice el texto. "ia": lo propone la IA porque la escena lo pide sin decirlo. "regla": lo
   * sugiere una regla del dominio (RF-04) y el organizador lo ha aceptado.
   */
  origen: "guion" | "ia" | "regla";
  /** Frase exacta del guion de la que sale, para marcarla en el texto. */
  cita?: string;
  estado: EstadoNecesidad;
  /** Coste previsto en euros, si cuesta dinero. Pasa al presupuesto. */
  coste?: number;
}

/** Atajo para escribir necesidades: con cita sale del guion, sin cita la propone la IA. */
export const necesidad = (
  escenaId: string,
  departamento: Departamento,
  texto: string,
  cita: string | undefined,
  estado: EstadoNecesidad = "pendiente",
  coste?: number,
): Necesidad => ({
  escenaId,
  departamento,
  texto,
  origen: cita ? "guion" : "ia",
  ...(cita ? { cita } : {}),
  estado,
  ...(coste ? { coste } : {}),
});

/** Reparto: el número es el del plan de rodaje (1 = protagonista). */
export interface Interprete {
  numero: number;
  personaje: string;
  nombre: string;
  /** Minutos de maquillaje y vestuario antes de estar listo para rodar. */
  preparacion: number;
  /** Menor de edad: horario limitado y tutor en el set. */
  menor?: boolean;
  /** Solo pone la voz: se graba antes, no se cita en las hojas. */
  soloVoz?: boolean;
}

export interface MiembroEquipo {
  nombre: string;
  puesto: string;
  area: "Dirección" | "Producción" | "Cámara" | "Sonido" | "Arte" | "Vestuario y maquillaje";
}

export type EstadoPermiso = "concedido" | "solicitado" | "pendiente";

export interface SitioReal {
  /** Nombre del sitio en el guion (place). */
  sitio: string;
  lugar: string;
  zona: string;
  permiso: EstadoPermiso;
  notas: string;
}

/** Datos de cada jornada que pone producción. Las escenas las propone el plan (ADR-002). */
export interface Jornada {
  numero: number;
  fecha: string;
  citacion: string;
  inicio: string;
  amanecer: string;
  atardecer: string;
  /** Solo en rodajes que dependen de la marea. */
  bajamar?: string;
}

/** Tipos de plano del storyboard. */
export type TipoPlano = "PG" | "PM" | "PP" | "PD" | "PA" | "CP";

export const TIPOS_PLANO: Record<TipoPlano, string> = {
  PG: "Plano general",
  PA: "Plano americano",
  PM: "Plano medio",
  PP: "Primer plano",
  PD: "Plano detalle",
  CP: "Contraplano",
};

export interface Plano {
  escenaId: string;
  tipo: TipoPlano;
  descripcion: string;
  movimiento?: string;
}

/** Viñeta dibujada (fichero en `public/`) o el motivo por el que el proveedor no la dibujó (RF-16). */
export type Vineta = { archivo: string } | { motivo: string };

export interface Vinetas {
  proveedor: string | null;
  vinetas: Record<string, Vineta>;
}

export interface LineaPresupuesto {
  id: string;
  concepto: string;
  /** De dónde sale la línea, para poder rastrearla. */
  origen?: string;
  cantidad: number;
  unidad: string;
  precio: number;
  /** Necesidad del desglose a la que corresponde, si la hay ("escena|texto"). */
  necesidad?: string;
}

export interface Capitulo {
  numero: number;
  nombre: string;
  lineas: LineaPresupuesto[];
}

export interface ProyectoEjemplo {
  /** Parte de la URL: `/proyectos/ejemplo/<slug>`. También separa lo guardado en el navegador. */
  slug: string;
  formato: string;
  /** Una frase para la tarjeta del inicio. */
  resumen: string;
  guion: string;
  /** Desglose y plan calculados con el código del dominio al construir la página: sin IA ni base de datos. */
  analisis: ScriptAnalysis;
  necesidades: Necesidad[];
  reparto: Interprete[];
  /**
   * Quién sale en cada escena, hable o no. El lector de Fountain solo ve a quien tiene diálogo, y
   * cuenta como presentes a las voces por teléfono o radio: esto es lo que corrige la IA en el desglose.
   */
  apariciones: Record<string, string[]>;
  equipo: MiembroEquipo[];
  sitios: SitioReal[];
  jornadas: Jornada[];
  /** Orden de rodaje que fija la ayudante de dirección dentro de una jornada, cuando no es el del plan. */
  ordenAyudante: Record<number, string[]>;
  /** Avisos de producción que la IA saca del guion entero, no de una escena. */
  avisosGuion: string[];
  storyboard: Plano[];
  /** Cómo es cada personaje, para dibujar su ficha y usarla de referencia en las viñetas. */
  personajes: Record<string, Personaje>;
  vinetas: Vinetas;
  presupuesto: { capitulos: Capitulo[]; imprevistos: number };
}
