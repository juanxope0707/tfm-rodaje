import type { TimeOfDay } from "./script";

/**
 * Propuesta de plan de rodaje (RF-05 y RF-07). Funciones puras y deterministas (ADR-002):
 * con los mismos datos devuelven siempre el mismo plan.
 */

export interface PlanScene {
  id: string;
  /** Posición en el guion. Decide el orden dentro de cada localización. */
  order: number;
  setName: string;
  /** Sitio real al que el organizador ha asignado la localización. Si existe, agrupa por él. */
  placeId?: string;
  timeOfDay: TimeOfDay;
  eighths: number;
}

export interface PlanOptions {
  /** Ritmo de rodaje: octavos de página que se ruedan en una jornada. */
  eighthsPerDay: number;
  /** Máximo de localizaciones distintas en una misma jornada. Por defecto 2. */
  maxLocationsPerDay?: number;
}

/** Las escenas sin luz definida se ruedan con las de día. */
export type Light = "DIA" | "NOCHE";

export interface ShootingDayProposal {
  number: number;
  light: Light;
  sceneIds: string[];
  locations: string[];
  eighths: number;
}

export interface LocationEstimate {
  location: string;
  sceneIds: string[];
  dayEighths: number;
  nightEighths: number;
  estimatedDays: number;
}

function lightOf(scene: PlanScene): Light {
  return scene.timeOfDay === "NOCHE" ? "NOCHE" : "DIA";
}

function locationOf(scene: PlanScene): string {
  return scene.placeId ?? scene.setName;
}

function assertPositiveInteger(value: number, name: string): void {
  if (!Number.isInteger(value) || value < 1) {
    throw new RangeError(`${name} tiene que ser un entero mayor que 0 (recibido: ${value})`);
  }
}

/** Localizaciones en el orden en que aparecen por primera vez en el guion. */
function locationsInScriptOrder(scenes: PlanScene[]): string[] {
  const seen: string[] = [];
  for (const scene of [...scenes].sort((a, b) => a.order - b.order)) {
    const location = locationOf(scene);
    if (!seen.includes(location)) seen.push(location);
  }
  return seen;
}

/** Octavos, escenas y días estimados de cada localización, separando día y noche. */
export function estimateLocations(scenes: PlanScene[], eighthsPerDay: number): LocationEstimate[] {
  assertPositiveInteger(eighthsPerDay, "El ritmo de rodaje");
  return locationsInScriptOrder(scenes).map((location) => {
    const own = scenes.filter((s) => locationOf(s) === location).sort((a, b) => a.order - b.order);
    const sum = (light: Light) =>
      own.filter((s) => lightOf(s) === light).reduce((total, s) => total + s.eighths, 0);
    const dayEighths = sum("DIA");
    const nightEighths = sum("NOCHE");
    return {
      location,
      sceneIds: own.map((s) => s.id),
      dayEighths,
      nightEighths,
      estimatedDays: Math.ceil(dayEighths / eighthsPerDay) + Math.ceil(nightEighths / eighthsPerDay),
    };
  });
}

/**
 * Reparte las escenas en jornadas:
 * 1. Primero todo lo de día y después todo lo de noche, para cambiar el horario una sola vez.
 * 2. Dentro de cada luz, localización a localización en orden de aparición, y cada una en el orden
 *    del guion, para no ir y volver.
 * 3. Una jornada se llena hasta el ritmo configurado. Una escena más larga que el ritmo ocupa su
 *    propia jornada.
 * 4. Si sobra hueco, la jornada sigue en la siguiente localización hasta el máximo permitido.
 */
export function proposeSchedule(scenes: PlanScene[], options: PlanOptions): ShootingDayProposal[] {
  const capacity = options.eighthsPerDay;
  const maxLocations = options.maxLocationsPerDay ?? 2;
  assertPositiveInteger(capacity, "El ritmo de rodaje");
  assertPositiveInteger(maxLocations, "El máximo de localizaciones por jornada");

  for (const scene of scenes) {
    if (!Number.isInteger(scene.eighths) || scene.eighths < 1) {
      throw new RangeError(`La escena ${scene.id} tiene una duración no válida: ${scene.eighths}`);
    }
  }

  const locations = locationsInScriptOrder(scenes);
  const days: ShootingDayProposal[] = [];
  let current: ShootingDayProposal | null = null;

  for (const light of ["DIA", "NOCHE"] as const) {
    for (const location of locations) {
      const block = scenes
        .filter((s) => lightOf(s) === light && locationOf(s) === location)
        .sort((a, b) => a.order - b.order);

      for (const scene of block) {
        const isNewLocation = current !== null && !current.locations.includes(location);
        const needsNewDay =
          current === null ||
          current.light !== light ||
          current.eighths + scene.eighths > capacity ||
          (isNewLocation && current.locations.length >= maxLocations);

        if (needsNewDay) {
          current = { number: days.length + 1, light, sceneIds: [], locations: [], eighths: 0 };
          days.push(current);
        }
        const day = current as ShootingDayProposal;
        day.sceneIds.push(scene.id);
        day.eighths += scene.eighths;
        if (!day.locations.includes(location)) day.locations.push(location);
      }
    }
  }
  return days;
}
