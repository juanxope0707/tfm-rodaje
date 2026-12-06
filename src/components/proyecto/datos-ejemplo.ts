import type { SceneBreakdown } from "@/application/analizar-guion";
import { DEMO } from "@/content/demo";
import {
  APARICIONES,
  JORNADAS,
  NECESIDADES,
  ORDEN_AYUDANTE,
  REPARTO,
  SITIOS,
  type Necesidad,
} from "@/content/ejemplo-produccion";
import type { IntExt, TimeOfDay } from "@/domain/script";

/** Consultas sobre el proyecto de ejemplo que usan varias secciones del prototipo. */

export const ESCENAS = DEMO.scenes;
const POR_ID = new Map(ESCENAS.map((e) => [e.id, e]));

export function escena(id: string): SceneBreakdown {
  const e = POR_ID.get(id);
  if (!e) throw new Error(`No existe la escena ${id}`);
  return e;
}

export function necesidadesDe(escenaId: string): Necesidad[] {
  return NECESIDADES.filter((n) => n.escenaId === escenaId);
}

/** Quién sale en la escena, hable o no (el lector de Fountain solo ve a quien habla). */
export function repartoDe(escenaId: string): string[] {
  return APARICIONES[escenaId] ?? escena(escenaId).characters;
}

/** Número de reparto de cada personaje (1 = protagonista), como en un plan de rodaje. */
export function numeroReparto(personaje: string): number | undefined {
  return REPARTO.find((r) => r.personaje === personaje)?.numero;
}

export function jornadaDe(escenaId: string): number | undefined {
  return DEMO.schedule.find((d) => d.sceneIds.includes(escenaId))?.number;
}

/** Escenas de la jornada en el orden de rodaje: el de la ayudante de dirección o el del plan. */
export function escenasDeJornada(numero: number): string[] {
  return ORDEN_AYUDANTE[numero] ?? DEMO.schedule.find((d) => d.number === numero)?.sceneIds ?? [];
}

export function sitioReal(sitio: string) {
  return SITIOS.find((s) => s.sitio === sitio);
}

/** Colores de las tiras del plan: interior día blanco, exterior día amarillo, interior noche azul y exterior noche verde. */
export function colorTira(intExt: IntExt, luz: TimeOfDay): string {
  const noche = luz === "NOCHE";
  const exterior = intExt === "EXT";
  if (noche) return exterior ? "#bbf7d0" : "#bfdbfe";
  return exterior ? "#fef08a" : "#ffffff";
}

export const FECHA_LARGA = new Intl.DateTimeFormat("es-ES", {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

export function fechaDe(iso: string): string {
  return FECHA_LARGA.format(new Date(`${iso}T12:00:00Z`));
}

function aMinutos(hora: string): number {
  const [h, m] = hora.split(":").map(Number);
  return h * 60 + m;
}

export function aHora(minutos: number): string {
  const total = ((minutos % 1440) + 1440) % 1440;
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}

export type FilaHorario =
  | { tipo: "escena"; hora: string; escena: SceneBreakdown; minutos: number }
  | { tipo: "pausa"; hora: string; texto: string; minutos: number };

/**
 * Horario orientativo de una jornada: 20 minutos por octavo (mínimo 30 por escena), 45 minutos
 * para cambiar de localización y una comida o cena de 45 minutos pasadas cuatro horas.
 */
export function horarioDe(numero: number, escenaIds?: string[]): FilaHorario[] {
  const dia = DEMO.schedule.find((d) => d.number === numero);
  const datos = JORNADAS.find((j) => j.numero === numero);
  if (!dia || !datos) return [];
  const ids = escenaIds ?? escenasDeJornada(numero);
  const filas: FilaHorario[] = [];
  let reloj = aMinutos(datos.inicio);
  let anterior: string | null = null;
  let comido = false;
  for (const id of ids) {
    const e = escena(id);
    if (anterior && anterior !== e.place) {
      filas.push({ tipo: "pausa", hora: aHora(reloj), texto: `Cambio a ${e.place}`, minutos: 45 });
      reloj += 45;
    }
    if (!comido && reloj - aMinutos(datos.inicio) >= 240) {
      const texto = dia.light === "NOCHE" ? "Cena" : "Comida";
      filas.push({ tipo: "pausa", hora: aHora(reloj), texto, minutos: 45 });
      reloj += 45;
      comido = true;
    }
    const minutos = Math.max(30, e.eighths * 20);
    filas.push({ tipo: "escena", hora: aHora(reloj), escena: e, minutos });
    reloj += minutos;
    anterior = e.place;
  }
  filas.push({ tipo: "pausa", hora: aHora(reloj), texto: "Fin de rodaje previsto", minutos: 0 });
  return filas;
}

/** Hora a la que tiene que llegar cada intérprete: su preparación antes de su primera escena. */
export function citacionDe(numero: number, personaje: string): string | null {
  const interprete = REPARTO.find((r) => r.personaje === personaje);
  const primera = horarioDe(numero).find((f) => f.tipo === "escena" && repartoDe(f.escena.id).includes(personaje));
  if (!interprete || !primera) return null;
  return aHora(aMinutos(primera.hora) - interprete.preparacion);
}

export function horaMas(hora: string, minutos: number): string {
  return aHora(aMinutos(hora) + minutos);
}
