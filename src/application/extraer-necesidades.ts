import { z } from "zod";
import { acceptExtracted, sceneText, type ExtractedNeed } from "@/domain/explicit-needs";
import type { ScriptElement } from "@/domain/script";
import { NEED_CATEGORIES, type NeedCategory, type NeedRepository } from "./necesidades";

/**
 * Necesidades explícitas con IA (RF-03, ADR-018). La IA lee el guion y propone; este caso de uso valida
 * la respuesta con Zod, el dominio comprueba que cada cita exista en su escena y solo entonces se guarda.
 * El guion es dato, nunca instrucción (RNF-07): aunque la IA "obedezca" algo escrito en el guion, solo
 * puede devolver necesidades, y las que no citan una frase real se descartan.
 */

// ── Puertos ─────────────────────────────────────────────────────────────────

/** Lo que se manda a la IA de cada escena: una referencia corta, nunca el identificador de la base de datos. */
export interface ExtractionScene {
  ref: string;
  heading: string;
  text: string;
}

export interface NeedExtractor {
  /** Devuelve la respuesta tal cual; la valida el caso de uso. Lanza si el proveedor falla o se niega. */
  extract(scenes: ExtractionScene[]): Promise<unknown>;
}

/** Cupo diario de IA por usuario (RNF-03). Devuelve false si ya no queda. */
export interface AiQuota {
  consume(kind: "guion"): Promise<boolean>;
}

// ── Forma de la respuesta ───────────────────────────────────────────────────

/** Esquema que se pide a la IA (salida estructurada). Las restricciones finas se comprueban después. */
export const ExtractionResponse = z.object({
  needs: z.array(
    z.object({
      scene: z.string().describe("Referencia de la escena, tal como viene en el guion"),
      category: z.enum(NEED_CATEGORIES),
      description: z.string().describe("Qué hace falta, en pocas palabras"),
      quote: z.string().describe("Frase exacta del guion de la que sale, copiada sin cambios"),
    }),
  ),
});

/** Cada necesidad se valida por separado: una mal formada se descarta sin tirar las demás. */
const ExtractedItem = z.object({
  scene: z.string().min(1).max(20),
  category: z.enum(NEED_CATEGORIES),
  description: z.string().trim().min(1).max(300),
  quote: z.string().trim().min(1).max(500),
});

const Envelope = z.object({ needs: z.array(z.unknown()) });

// ── Caso de uso ─────────────────────────────────────────────────────────────

/** Escenas por llamada: un guion largo no cabe bien en una sola respuesta. */
export const BATCH_SIZE = 25;

/**
 * Tope de una lectura. El cupo diario cuenta lecturas, así que sin esto un guion enorme gastaría en una sola
 * lo que quisiera (RNF-03, OWASP LLM10). Un corto de 40 páginas ronda los 100 000 caracteres.
 */
export const MAX_SCENES = 150;
export const MAX_CHARS = 150_000;

export interface ExtractionInputScene {
  id: string;
  order: number;
  heading: string;
  elements: readonly ScriptElement[];
}

export type ExtractionResult =
  | { ok: true; added: number; rejected: number; duplicates: number }
  | { ok: false; error: string };

export interface ExtractionDeps {
  repo: NeedRepository;
  extractor: NeedExtractor;
  quota: AiQuota;
}

const MENSAJE_FORMA = "La respuesta de la IA no se ha podido leer. No se ha guardado nada; inténtalo de nuevo.";

export async function extractExplicitNeeds(
  { repo, extractor, quota }: ExtractionDeps,
  projectId: string,
  scenes: readonly ExtractionInputScene[],
): Promise<ExtractionResult> {
  if (!z.string().uuid().safeParse(projectId).success) return { ok: false, error: "No se encuentra el proyecto." };
  if (!scenes.length) return { ok: false, error: "El proyecto no tiene escenas que leer." };

  const byRef = new Map(scenes.map((s) => [String(s.order), s]));
  const payload: ExtractionScene[] = scenes.map((s) => ({ ref: String(s.order), heading: s.heading, text: sceneText(s.elements) }));
  const chars = payload.reduce((sum, s) => sum + s.heading.length + s.text.length, 0);
  if (scenes.length > MAX_SCENES || chars > MAX_CHARS) {
    return {
      ok: false,
      error: "El guion es demasiado largo para leerlo con IA (máximo 150 escenas y 150 000 caracteres). Puedes añadir las necesidades a mano.",
    };
  }

  if (!(await quota.consume("guion"))) {
    return { ok: false, error: "Has llegado al límite diario de lecturas con IA. Vuelve a intentarlo mañana." };
  }

  // Primero se leen todas las tandas; si una falla, no se guarda nada a medias
  const candidates: ExtractedNeed<NeedCategory>[] = [];
  let malformed = 0;
  for (let i = 0; i < payload.length; i += BATCH_SIZE) {
    let raw: unknown;
    try {
      raw = await extractor.extract(payload.slice(i, i + BATCH_SIZE));
    } catch {
      return { ok: false, error: "La IA no ha respondido. No se ha guardado nada; inténtalo de nuevo en un momento." };
    }
    const envelope = Envelope.safeParse(raw);
    if (!envelope.success) return { ok: false, error: MENSAJE_FORMA };
    for (const item of envelope.data.needs) {
      const parsed = ExtractedItem.safeParse(item);
      const scene = parsed.success ? byRef.get(parsed.data.scene) : undefined;
      if (!parsed.success || !scene) {
        malformed++;
        continue;
      }
      const { category, description, quote } = parsed.data;
      candidates.push({ sceneId: scene.id, category, description, quote });
    }
  }

  const { accepted, rejected, duplicates } = acceptExtracted(candidates, scenes, await repo.list(projectId));
  for (const n of accepted) {
    await repo.add(projectId, {
      sceneId: n.sceneId,
      category: n.category,
      description: n.description,
      origin: "explicita",
      sourceQuote: n.quote,
    });
  }
  return { ok: true, added: accepted.length, rejected: rejected + malformed, duplicates };
}
