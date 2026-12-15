import { formatEighths } from "./eighths";
import type { TimeOfDay } from "./script";

/**
 * Plan ajustado y con fechas (RF-08, RF-09, RF-10). Funciones puras (ADR-002, ADR-020): el plan que ha
 * movido el organizador se repasa contra las escenas del guion y los avisos se recalculan en cada cambio.
 * Las jornadas se numeran por su posición en el plan (la primera es la 1).
 */

export interface PlanDay {
  sceneIds: string[];
  /** Fecha del rodaje, AAAA-MM-DD. */
  date?: string;
  /** Hora de citación, HH:MM. */
  callTime?: string;
  /** Hora de fin, HH:MM. Si es anterior a la citación, la jornada acaba al día siguiente. */
  wrapTime?: string;
}

export interface WarningScene {
  id: string;
  order: number;
  eighths: number;
  timeOfDay: TimeOfDay;
  /** Sitio real (o decorado, si aún no tiene sitio) donde se rueda. */
  location: string;
  /** Quién sale en la escena. */
  characters: readonly string[];
  /** Sale un menor (lo deduce la regla de menores de RF-04). */
  minor?: boolean;
}

export interface WarningOptions {
  eighthsPerDay: number;
  minRestHours: number;
  /** Localizaciones del plan que todavía no tienen dirección. */
  locationsWithoutAddress?: readonly string[];
}

export type PlanWarning =
  | { kind: "sin-fecha"; day: number }
  | { kind: "sin-direccion"; day: number; location: string }
  | { kind: "descanso-corto"; day: number; hours: number; minimum: number }
  | { kind: "ritmo"; day: number; eighths: number; limit: number }
  | { kind: "una-escena"; day: number; character: string; sceneId: string }
  | { kind: "menores-noche"; day: number; sceneId: string };

/**
 * Repasa un plan guardado contra las escenas que hay ahora: quita las que ya no existen y las repetidas
 * (una escena se rueda en una sola jornada) y pone las que faltan en una jornada nueva al final.
 */
export function reconcilePlan(saved: readonly PlanDay[], sceneIds: readonly string[]): PlanDay[] {
  const known = new Set(sceneIds);
  const placed = new Set<string>();
  const days = saved.map((day) => ({
    ...day,
    sceneIds: day.sceneIds.filter((id) => {
      if (!known.has(id) || placed.has(id)) return false;
      placed.add(id);
      return true;
    }),
  }));
  const missing = sceneIds.filter((id) => !placed.has(id));
  return missing.length > 0 ? [...days, { sceneIds: missing }] : days;
}

function minutesOf(time: string): number {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
}

/** Minutos desde el 1 de enero de 1970 (UTC) a esa fecha y hora: sin husos ni cambios de hora. */
function absoluteMinutes(date: string, time: string): number {
  const [y, mo, d] = date.split("-").map(Number);
  return Date.UTC(y, mo - 1, d) / 60_000 + minutesOf(time);
}

/** Horas de descanso entre el fin de una jornada y la citación de la siguiente, o null si falta algún dato. */
export function restHours(previous: PlanDay, next: PlanDay): number | null {
  if (!previous.date || !previous.callTime || !previous.wrapTime || !next.date || !next.callTime) return null;
  let wrap = absoluteMinutes(previous.date, previous.wrapTime);
  if (minutesOf(previous.wrapTime) < minutesOf(previous.callTime)) wrap += 24 * 60;
  return (absoluteMinutes(next.date, next.callTime) - wrap) / 60;
}

/**
 * Avisos del plan (RF-10), jornada a jornada:
 * - jornada con escenas y sin fecha, y localización sin dirección (una vez por jornada);
 * - descanso por debajo del mínimo, en orden de fechas (avisa en la jornada que empieza demasiado pronto);
 * - jornada con más octavos que el ritmo;
 * - intérprete que viene un día por una sola escena, si tiene más escenas en otras jornadas (informativo:
 *   si solo tiene una en todo el guion no hay nada que agrupar);
 * - menores en escenas de noche.
 */
export function planWarnings(
  days: readonly PlanDay[],
  scenes: readonly WarningScene[],
  options: WarningOptions,
): PlanWarning[] {
  const byId = new Map(scenes.map((s) => [s.id, s]));
  const without = new Set(options.locationsWithoutAddress ?? []);
  const totalScenes = new Map<string, number>();
  for (const day of days) {
    for (const id of day.sceneIds) {
      for (const c of byId.get(id)?.characters ?? []) totalScenes.set(c, (totalScenes.get(c) ?? 0) + 1);
    }
  }

  const rest = new Map<number, PlanWarning>();
  const dated = days
    .map((day, index) => ({ day, number: index + 1 }))
    .filter((d) => d.day.date && d.day.sceneIds.length > 0)
    .sort((a, b) => a.day.date!.localeCompare(b.day.date!) || a.number - b.number);
  for (let i = 1; i < dated.length; i++) {
    const hours = restHours(dated[i - 1].day, dated[i].day);
    if (hours !== null && hours < options.minRestHours) {
      rest.set(dated[i].number, { kind: "descanso-corto", day: dated[i].number, hours, minimum: options.minRestHours });
    }
  }

  const warnings: PlanWarning[] = [];
  days.forEach((day, index) => {
    const number = index + 1;
    const own = day.sceneIds.flatMap((id) => byId.get(id) ?? []);
    if (own.length === 0) return;
    if (!day.date) warnings.push({ kind: "sin-fecha", day: number });
    for (const location of new Set(own.map((s) => s.location))) {
      if (without.has(location)) warnings.push({ kind: "sin-direccion", day: number, location });
    }
    const restWarning = rest.get(number);
    if (restWarning) warnings.push(restWarning);
    const eighths = own.reduce((total, s) => total + s.eighths, 0);
    if (eighths > options.eighthsPerDay) {
      warnings.push({ kind: "ritmo", day: number, eighths, limit: options.eighthsPerDay });
    }
    const characters = [...new Set(own.flatMap((s) => s.characters))];
    for (const character of characters) {
      const here = own.filter((s) => s.characters.includes(character));
      if (here.length === 1 && totalScenes.get(character)! > 1) {
        warnings.push({ kind: "una-escena", day: number, character, sceneId: here[0].id });
      }
    }
    for (const s of own) {
      if (s.minor && s.timeOfDay === "NOCHE") warnings.push({ kind: "menores-noche", day: number, sceneId: s.id });
    }
  });
  return warnings;
}

const pages = (eighths: number) => `${formatEighths(eighths)} pág.`;

/** El aviso contado al organizador. */
export function warningText(warning: PlanWarning): string {
  switch (warning.kind) {
    case "sin-fecha":
      return "Jornada sin fecha";
    case "sin-direccion":
      return `${warning.location} no tiene dirección: ponla en Localizaciones`;
    case "descanso-corto":
      return warning.hours < 0
        ? "Se solapa con la jornada anterior"
        : `Solo ${warning.hours} h de descanso desde la jornada anterior (mínimo ${warning.minimum} h)`;
    case "ritmo":
      return `${pages(warning.eighths)} y pasa del ritmo previsto (${pages(warning.limit)} por jornada)`;
    case "una-escena":
      return `${warning.character} viene solo para una escena: puede ir en otra jornada suya`;
    case "menores-noche":
      return "Menores en una escena de noche: revisa el horario permitido";
  }
}
