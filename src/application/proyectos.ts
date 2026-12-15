import { z } from "zod";
import type { IntExt, ScriptElement, TimeOfDay } from "@/domain/script";
import { breakdownScript, buildAnalysis, speakersOf, synopsisOf, type ScriptAnalysis } from "./analizar-guion";

/**
 * Casos de uso de proyectos (RF-01, RF-18). Solo hablan con el puerto ProjectRepository: no
 * saben nada de Supabase (regla de dependencias, ver CLAUDE.md).
 */

// ── Puerto ──────────────────────────────────────────────────────────────────

export interface NewProjectData {
  title: string;
  fileName: string;
  source: string;
  titlePage: Record<string, string>;
  places: string[];
  sets: { name: string; place: string }[];
  characters: string[];
  scenes: {
    order: number;
    number?: string;
    heading: string;
    intExt: IntExt;
    timeOfDay: TimeOfDay;
    set: string;
    eighths: number;
    elements: ScriptElement[];
    characters: string[];
  }[];
}

export interface ProjectSummary {
  id: string;
  title: string;
  sceneCount: number;
  updatedAt: string;
}

/** Escena tal como se guarda: lo que hace falta para recalcular el desglose. */
export interface StoredScene {
  id: string;
  order: number;
  number?: string;
  heading: string;
  intExt: IntExt;
  timeOfDay: TimeOfDay;
  eighths: number;
  setName: string;
  placeName?: string;
  elements: ScriptElement[];
}

export interface StoredProject {
  id: string;
  title: string;
  author?: string;
  eighthsPerDay: number;
  maxLocationsPerDay: number;
  /** Descanso mínimo entre jornadas, en horas (RF-10). 12 si no se ha leído. */
  minRestHours?: number;
  scenes: StoredScene[];
}

/** Todas las operaciones van con la sesión del usuario: la RLS decide qué ve. */
export interface ProjectRepository {
  create(data: NewProjectData): Promise<string>;
  list(): Promise<ProjectSummary[]>;
  get(id: string): Promise<StoredProject | null>;
}

// ── Crear un proyecto subiendo el guion ─────────────────────────────────────

export const MAX_SOURCE_CHARS = 500_000;

export const NewProjectInput = z.object({
  title: z.string().trim().max(200, "El título no puede pasar de 200 caracteres").optional(),
  fileName: z.string().trim().min(1, "Falta el nombre del archivo").max(255),
  source: z
    .string()
    .min(1, "El guion está vacío")
    .max(MAX_SOURCE_CHARS, "El guion es demasiado largo para un corto (máximo 500 000 caracteres)"),
});
export type NewProjectInput = z.input<typeof NewProjectInput>;

export type CreateResult = { ok: true; id: string } | { ok: false; error: string };

function titleFromFileName(fileName: string): string {
  return fileName.replace(/\.(fountain|spmd|txt|pdf)$/i, "").replace(/[_-]+/g, " ").trim() || "Sin título";
}

export async function createProjectFromScript(
  repo: ProjectRepository,
  input: NewProjectInput,
): Promise<CreateResult> {
  const parsedInput = NewProjectInput.safeParse(input);
  if (!parsedInput.success) return { ok: false, error: parsedInput.error.issues[0].message };
  const { fileName, source } = parsedInput.data;

  const script = breakdownScript(source);
  if (script.scenes.length === 0) {
    return {
      ok: false,
      error:
        "No he encontrado ninguna escena. Cada escena tiene que empezar con un encabezado como INT. CASA - NOCHE, con una línea en blanco antes y otra después.",
    };
  }

  const title = (parsedInput.data.title || script.title || titleFromFileName(fileName)).slice(0, 200);
  const sets = new Map<string, string>();
  for (const scene of script.scenes) sets.set(scene.setName, scene.place);

  const id = await repo.create({
    title,
    fileName,
    source,
    titlePage: script.titlePage,
    places: [...new Set(sets.values())],
    sets: [...sets].map(([name, place]) => ({ name, place })),
    characters: [...new Set(script.scenes.flatMap((s) => s.characters))],
    scenes: script.scenes.map((s) => ({
      order: s.order,
      number: s.number,
      heading: s.heading,
      intExt: s.intExt,
      timeOfDay: s.timeOfDay,
      set: s.setName,
      eighths: s.eighths,
      elements: s.elements,
      characters: s.characters,
    })),
  });
  return { ok: true, id };
}

// ── Ver un proyecto ─────────────────────────────────────────────────────────

/** Recalcula el desglose de un proyecto guardado con las mismas funciones que la demo. */
export function analysisOf(project: StoredProject): ScriptAnalysis {
  return buildAnalysis(
    { title: project.title, author: project.author },
    project.scenes.map((s) => ({
      id: s.id,
      order: s.order,
      number: s.number,
      heading: s.heading,
      intExt: s.intExt,
      setName: s.setName,
      place: s.placeName ?? s.setName,
      timeOfDay: s.timeOfDay,
      eighths: s.eighths,
      characters: speakersOf(s.elements),
      synopsis: synopsisOf(s.elements),
    })),
    { eighthsPerDay: project.eighthsPerDay, maxLocationsPerDay: project.maxLocationsPerDay },
  );
}
