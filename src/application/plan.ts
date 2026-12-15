import { z } from "zod";
import { reconcilePlan, type PlanDay, type WarningScene } from "@/domain/plan";
import type { Light, ShootingDayProposal } from "@/domain/schedule";
import { suggestNeeds } from "@/domain/suggested-needs";
import { speakersOf } from "./analizar-guion";
import { analysisOf, type ProjectRepository, type StoredProject } from "./proyectos";

/**
 * Plan de rodaje guardado (RF-08, RF-09, RF-10, ADR-020). El organizador mueve las tiras y pone fecha y
 * horas a cada jornada; se guarda el plan entero de una vez. Mientras no se guarda, el plan es la
 * propuesta del dominio (RF-07). Los casos de uso solo hablan con los puertos.
 */

// ── Modelo y puerto ─────────────────────────────────────────────────────────

/** Jornada tal como se guarda: su número es su posición en la lista. */
export interface SavedDay extends PlanDay {
  light: Light;
}

export interface PlanRepository {
  /** Jornadas en orden, o una lista vacía si el plan aún no se ha guardado. */
  get(projectId: string): Promise<SavedDay[]>;
  /** Sustituye el plan entero del proyecto. */
  replace(projectId: string, days: SavedDay[]): Promise<void>;
}

// ── Leer el plan ────────────────────────────────────────────────────────────

const MIN_REST_HOURS = 12;

export const minRestOf = (project: StoredProject) => project.minRestHours ?? MIN_REST_HOURS;

/** El plan que se ve: el guardado (repasado contra el guion) o, si no hay, la propuesta. */
export function planOf(
  project: StoredProject,
  saved: readonly SavedDay[],
): { days: PlanDay[]; proposal: PlanDay[]; saved: boolean } {
  const proposal = analysisOf(project).schedule.map((d) => ({ sceneIds: [...d.sceneIds] }));
  if (saved.length === 0) return { days: proposal, proposal, saved: false };
  const days = reconcilePlan(
    saved.map((day) => ({
      sceneIds: day.sceneIds,
      ...(day.date ? { date: day.date } : {}),
      ...(day.callTime ? { callTime: day.callTime } : {}),
      ...(day.wrapTime ? { wrapTime: day.wrapTime } : {}),
    })),
    project.scenes.map((s) => s.id),
  );
  return { days, proposal, saved: true };
}

const lightOf = (project: StoredProject, sceneIds: readonly string[]): Light => {
  const scenes = project.scenes.filter((s) => sceneIds.includes(s.id));
  return scenes.length > 0 && scenes.every((s) => s.timeOfDay === "NOCHE") ? "NOCHE" : "DIA";
};

/** El plan con la forma de la propuesta, para que el desglose por jornada y las hojas lo sigan (RF-08). */
export function scheduleOf(project: StoredProject, days: readonly PlanDay[]): ShootingDayProposal[] {
  return days.map((day, index) => {
    const scenes = day.sceneIds.flatMap((id) => project.scenes.find((s) => s.id === id) ?? []);
    return {
      number: index + 1,
      light: lightOf(project, day.sceneIds),
      sceneIds: [...day.sceneIds],
      locations: [...new Set(scenes.map((s) => s.placeName ?? s.setName))],
      eighths: scenes.reduce((total, s) => total + s.eighths, 0),
    };
  });
}

/** Lo que necesitan los avisos de cada escena. Los menores salen de la regla de RF-04. */
export function warningScenesOf(project: StoredProject): WarningScene[] {
  const minors = new Set(
    suggestNeeds(project.scenes)
      .filter((s) => s.rule === "menores")
      .map((s) => s.sceneId),
  );
  return project.scenes.map((s) => ({
    id: s.id,
    order: s.order,
    eighths: s.eighths,
    timeOfDay: s.timeOfDay,
    location: s.placeName ?? s.setName,
    characters: speakersOf(s.elements),
    minor: minors.has(s.id),
  }));
}

// ── Guardar el plan ─────────────────────────────────────────────────────────

const empty = (v: unknown) => (v === "" || v === null ? undefined : v);

const isRealDate = (value: string) => {
  const [y, m, d] = value.split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
};

const DateField = z.preprocess(
  empty,
  z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Fecha no válida.")
    .refine(isRealDate, "Fecha no válida.")
    .optional(),
);
const TimeField = z.preprocess(empty, z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Hora no válida.").optional());

export const PlanInput = z.object({
  days: z
    .array(
      z.object({
        sceneIds: z.array(z.string().max(100)).max(500),
        date: DateField,
        callTime: TimeField,
        wrapTime: TimeField,
      }),
    )
    .min(1, "El plan necesita al menos una jornada.")
    .max(60, "Como mucho 60 jornadas."),
});
export type PlanInput = z.input<typeof PlanInput>;

export type SavePlanResult = { ok: true } | { ok: false; error: string };

/**
 * RF-08 y RF-09: guarda el plan tal como lo ha dejado el organizador. Cada escena del guion tiene que
 * ir una sola vez (así no se pierde ninguna al mover tiras), y la luz de cada jornada se calcula aquí.
 */
export async function savePlan(
  deps: { plans: PlanRepository; projects: Pick<ProjectRepository, "get"> },
  projectId: string,
  input: unknown,
): Promise<SavePlanResult> {
  const parsed = PlanInput.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };

  const project = z.string().uuid().safeParse(projectId).success ? await deps.projects.get(projectId) : null;
  if (!project) return { ok: false, error: "No se encuentra el proyecto." };

  const planned = parsed.data.days.flatMap((d) => d.sceneIds);
  const expected = project.scenes.map((s) => s.id);
  if (planned.length !== expected.length || new Set(planned).size !== planned.length || !expected.every((id) => planned.includes(id))) {
    return { ok: false, error: "El plan tiene que llevar cada escena del guion una sola vez." };
  }

  await deps.plans.replace(
    project.id,
    parsed.data.days.map((d) => ({
      light: lightOf(project, d.sceneIds),
      sceneIds: d.sceneIds,
      ...(d.date ? { date: d.date } : {}),
      ...(d.callTime ? { callTime: d.callTime } : {}),
      ...(d.wrapTime ? { wrapTime: d.wrapTime } : {}),
    })),
  );
  return { ok: true };
}
