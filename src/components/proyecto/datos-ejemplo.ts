import type { SceneBreakdown } from "@/application/analizar-guion";
import { ejemploPorSlug } from "@/content/ejemplos";
import type { Necesidad, ProyectoEjemplo } from "@/content/ejemplos/tipos";
import type { IntExt, TimeOfDay } from "@/domain/script";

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

const DIA_Y_MES = new Intl.DateTimeFormat("es-ES", { day: "numeric", month: "long", timeZone: "UTC" });

/** "Del 12 de julio al 21 de julio de 2027": de la primera a la última fecha, o undefined si no hay ninguna. */
export function fechasDeRodaje(fechas: readonly string[]): string | undefined {
  const orden = [...fechas].sort();
  if (orden.length === 0) return undefined;
  const [primera, ultima] = [orden[0], orden[orden.length - 1]];
  const corta = (iso: string) => DIA_Y_MES.format(new Date(`${iso}T12:00:00Z`));
  const anyo = (iso: string) => ` de ${iso.slice(0, 4)}`;
  if (primera === ultima) return `El ${corta(primera)}${anyo(primera)}`;
  const anyoPrimera = primera.slice(0, 4) === ultima.slice(0, 4) ? "" : anyo(primera);
  return `Del ${corta(primera)}${anyoPrimera} al ${corta(ultima)}${anyo(ultima)}`;
}

function aMinutos(hora: string): number {
  const [h, m] = hora.split(":").map(Number);
  return h * 60 + m;
}

export function aHora(minutos: number): string {
  const total = ((minutos % 1440) + 1440) % 1440;
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}

export function horaMas(hora: string, minutos: number): string {
  return aHora(aMinutos(hora) + minutos);
}

export type FilaHorario =
  | { tipo: "escena"; hora: string; escena: SceneBreakdown; minutos: number }
  | { tipo: "pausa"; hora: string; texto: string; minutos: number };

/**
 * Consultas que usan varias secciones del espacio de trabajo. Valen igual para un ejemplo que para
 * un proyecto guardado (ver `proyecto-guardado.ts`): solo miran los datos, no de dónde salen.
 */
export function consultasDe(p: ProyectoEjemplo) {
  const { analisis } = p;
  const porId = new Map(analisis.scenes.map((e) => [e.id, e]));

  function escena(id: string): SceneBreakdown {
    const e = porId.get(id);
    if (!e) throw new Error(`No existe la escena ${id}`);
    return e;
  }

  const necesidadesDe = (escenaId: string): Necesidad[] => p.necesidades.filter((n) => n.escenaId === escenaId);

  /** Quién sale en la escena, hable o no (el lector de Fountain solo ve a quien habla). */
  const repartoDe = (escenaId: string): string[] => p.apariciones[escenaId] ?? escena(escenaId).characters;

  /** Número de reparto de cada personaje (1 = protagonista), como en un plan de rodaje. */
  const numeroReparto = (personaje: string): number | undefined =>
    p.reparto.find((r) => r.personaje === personaje)?.numero;

  const jornadaDe = (escenaId: string): number | undefined =>
    analisis.schedule.find((d) => d.sceneIds.includes(escenaId))?.number;

  /** Escenas de la jornada en el orden de rodaje: el de la ayudante de dirección o el del plan. */
  const escenasDeJornada = (numero: number): string[] =>
    p.ordenAyudante[numero] ?? analisis.schedule.find((d) => d.number === numero)?.sceneIds ?? [];

  const sitioReal = (sitio: string) => p.sitios.find((s) => s.sitio === sitio);

  /**
   * Horario orientativo de una jornada: 20 minutos por octavo (mínimo 30 por escena), 45 minutos
   * para cambiar de localización y una comida o cena de 45 minutos pasadas cuatro horas.
   */
  function horarioDe(numero: number, escenaIds?: string[]): FilaHorario[] {
    const dia = analisis.schedule.find((d) => d.number === numero);
    const datos = p.jornadas.find((j) => j.numero === numero);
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
  function citacionDe(numero: number, personaje: string): string | null {
    const interprete = p.reparto.find((r) => r.personaje === personaje);
    const primera = horarioDe(numero).find((f) => f.tipo === "escena" && repartoDe(f.escena.id).includes(personaje));
    if (!interprete || !primera) return null;
    return aHora(aMinutos(primera.hora) - interprete.preparacion);
  }

  return {
    proyecto: p,
    escenas: analisis.scenes,
    escena,
    necesidadesDe,
    repartoDe,
    numeroReparto,
    jornadaDe,
    escenasDeJornada,
    sitioReal,
    horarioDe,
    citacionDe,
  };
}

export type Consultas = ReturnType<typeof consultasDe>;

const CACHE = new Map<string, Consultas>();

/** Consultas del ejemplo con ese slug. Las páginas comprueban antes que existe (si no, 404). */
export function consultas(slug: string): Consultas {
  let c = CACHE.get(slug);
  if (!c) {
    const p = ejemploPorSlug(slug);
    if (!p) throw new Error(`No existe el proyecto de ejemplo ${slug}`);
    c = consultasDe(p);
    CACHE.set(slug, c);
  }
  return c;
}
