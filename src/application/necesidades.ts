import { z } from "zod";
import { pendingSuggestions, suggestNeeds, type SuggestionScene } from "@/domain/suggested-needs";

/**
 * Necesidades guardadas de un proyecto (RF-02, RF-06). Los casos de uso solo hablan con el puerto
 * NeedRepository; el adaptador de Supabase lo implementa con la sesión del usuario (RLS).
 */

// ── Modelo ──────────────────────────────────────────────────────────────────

/** Categorías de la tabla `needs` (RF-03). */
export const NEED_CATEGORIES = [
  "attrezzo",
  "vestuario",
  "maquillaje",
  "vehiculos",
  "animales",
  "figuracion",
  "efectos",
  "sonido",
  "iluminacion",
  "equipo",
] as const;
export type NeedCategory = (typeof NEED_CATEGORIES)[number];

export type NeedStatus = "pendiente" | "conseguida";

export interface StoredNeed {
  id: string;
  sceneId: string;
  category: NeedCategory;
  description: string;
  /** explicita: la dice el guion o la pone el organizador. sugerida: deducida por regla o por la IA. */
  origin: "explicita" | "sugerida";
  /** Las sugeridas no cuentan hasta que el organizador las acepta (RF-04). */
  accepted: boolean;
  status: NeedStatus;
  responsibleId?: string;
  /** Frase del guion de la que sale. Las que pone el organizador no la tienen. */
  sourceQuote?: string;
}

export interface NewNeed {
  sceneId: string;
  category: NeedCategory;
  description: string;
  origin: StoredNeed["origin"];
  /** Solo las sugeridas: false es una sugerencia descartada (ADR-017). Por defecto, true. */
  accepted?: boolean;
  sourceQuote?: string;
}

// ── Puerto ──────────────────────────────────────────────────────────────────

/** Todas las operaciones llevan el proyecto: el adaptador filtra por él además de por la RLS. */
export interface NeedRepository {
  list(projectId: string): Promise<StoredNeed[]>;
  add(projectId: string, need: NewNeed): Promise<string>;
  /** Devuelve false si no existe o no es del usuario. */
  setStatus(projectId: string, needId: string, status: NeedStatus): Promise<boolean>;
  remove(projectId: string, needId: string): Promise<boolean>;
}

// ── Casos de uso ────────────────────────────────────────────────────────────

const Id = z.string().uuid();

const ManualNeedInput = z.object({
  sceneId: z.string(),
  category: z.enum(NEED_CATEGORIES, { error: "Elige un departamento de la lista." }),
  description: z
    .string()
    .trim()
    .min(1, "Escribe qué hace falta.")
    .max(300, "La descripción no puede pasar de 300 caracteres."),
});
/** Llega de un formulario: el departamento es texto libre hasta que se valida. */
export interface ManualNeedInput {
  sceneId: string;
  category: string;
  description: string;
}

export type AddResult = { ok: true; id: string } | { ok: false; error: string };

/**
 * RF-02: el organizador añade lo que el desglose no ha sacado. Cuenta como explícita (es un hecho
 * que el organizador confirma, no una sugerencia) y no lleva cita del guion (ADR-016).
 */
export async function addManualNeed(
  repo: NeedRepository,
  projectId: string,
  sceneIds: readonly string[],
  input: ManualNeedInput,
): Promise<AddResult> {
  const parsed = ManualNeedInput.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };
  const { sceneId, category, description } = parsed.data;
  if (!sceneIds.includes(sceneId)) return { ok: false, error: "Esa escena no es de este proyecto." };
  const id = await repo.add(projectId, { sceneId, category, description, origin: "explicita" });
  return { ok: true, id };
}

/** RF-06: marcar una necesidad como conseguida o devolverla a pendiente. */
export async function setNeedStatus(
  repo: NeedRepository,
  projectId: string,
  needId: string,
  obtained: boolean,
): Promise<boolean> {
  if (!Id.safeParse(projectId).success || !Id.safeParse(needId).success) return false;
  return repo.setStatus(projectId, needId, obtained ? "conseguida" : "pendiente");
}

export async function removeNeed(repo: NeedRepository, projectId: string, needId: string): Promise<boolean> {
  if (!Id.safeParse(projectId).success || !Id.safeParse(needId).success) return false;
  return repo.remove(projectId, needId);
}

/**
 * RF-04: el organizador acepta o descarta una sugerencia de las reglas. La sugerencia se vuelve a
 * calcular con el guion guardado, así que solo se puede guardar lo que las reglas dan para esa escena
 * (el navegador no elige el texto). Se guarda como `sugerida`: aceptada cuenta como una necesidad más,
 * descartada queda apuntada para que no vuelva a salir (ADR-017). Si ya se decidió, no se repite.
 */
export async function decideSuggestion(
  repo: NeedRepository,
  projectId: string,
  scenes: readonly SuggestionScene[],
  choice: { sceneId: string; rule: string },
  accept: boolean,
): Promise<boolean> {
  if (!Id.safeParse(projectId).success) return false;
  const suggestion = suggestNeeds(scenes.filter((s) => s.id === choice.sceneId)).find((s) => s.rule === choice.rule);
  if (!suggestion) return false;
  if (!pendingSuggestions([suggestion], await repo.list(projectId)).length) return true;
  await repo.add(projectId, {
    sceneId: suggestion.sceneId,
    category: suggestion.category,
    description: suggestion.description,
    origin: "sugerida",
    accepted: accept,
    ...(suggestion.quote ? { sourceQuote: suggestion.quote } : {}),
  });
  return true;
}
