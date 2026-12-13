import type { ScriptElement } from "./script";

/**
 * Necesidades explícitas que propone la IA (RF-03, ADR-018). La IA solo lee el guion (ADR-002): lo que
 * devuelve se comprueba aquí con funciones puras antes de guardarse. Cada necesidad tiene que citar una
 * frase que exista de verdad en su escena; si no, se descarta. Así una respuesta inventada o un guion que
 * intenta dar órdenes a la IA (RNF-07) no pueden colar nada que el guion no diga.
 */

export interface ExtractedNeed<C extends string> {
  sceneId: string;
  category: C;
  description: string;
  /** Frase exacta del guion de la que sale. */
  quote: string;
}

export interface QuoteScene {
  id: string;
  elements: readonly ScriptElement[];
}

export interface ExistingNeed {
  sceneId: string;
  description: string;
}

export interface Acceptance<C extends string> {
  accepted: ExtractedNeed<C>[];
  /** Citan una frase que no está en su escena, o una escena que no existe. */
  rejected: number;
  /** Ya estaban en la escena o salían dos veces. */
  duplicates: number;
}

/** Comillas, guiones y puntos suspensivos tipográficos que la IA puede escribir de otra forma. */
const TYPOGRAPHIC: [RegExp, string][] = [
  [/[“”„«»]/g, '"'],
  [/[‘’‚]/g, "'"],
  [/[–—]/g, "-"],
  [/…/g, "..."],
];

/** Para comparar textos: sin mayúsculas, con los espacios juntos y la tipografía unificada. */
export function normalizeForQuote(text: string): string {
  let t = text.normalize("NFC").toLocaleLowerCase("es");
  for (const [re, plain] of TYPOGRAPHIC) t = t.replace(re, plain);
  return t.replace(/\s+/g, " ").trim();
}

/** Todo el texto de la escena: acción, personajes, acotaciones y diálogos. */
export function sceneText(elements: readonly ScriptElement[]): string {
  return elements.map((e) => e.text).join("\n");
}

/** La cita sin la puntuación ni las comillas de los extremos, que la IA pone o quita a su gusto. */
function quoteCore(quote: string): string {
  return normalizeForQuote(quote).replace(/^[\s"'.,;:!?¡¿()-]+|[\s"'.,;:!?¡¿()-]+$/g, "");
}

/** ¿Está la frase en el texto de la escena? */
export function quoteInScene(quote: string, elements: readonly ScriptElement[]): boolean {
  const core = quoteCore(quote);
  return core.length > 0 && normalizeForQuote(sceneText(elements)).includes(core);
}

const key = (sceneId: string, description: string) => `${sceneId}|${normalizeForQuote(description)}`;

/**
 * Filtra lo que propone la IA: se queda con lo que cita una frase real de su escena, quita lo que ya
 * está en esa escena (con el mismo texto) y lo que sale repetido.
 */
export function acceptExtracted<C extends string>(
  candidates: readonly ExtractedNeed<C>[],
  scenes: readonly QuoteScene[],
  existing: readonly ExistingNeed[],
): Acceptance<C> {
  const byId = new Map(scenes.map((s) => [s.id, s]));
  const seen = new Set(existing.map((n) => key(n.sceneId, n.description)));
  const accepted: ExtractedNeed<C>[] = [];
  let rejected = 0;
  let duplicates = 0;

  for (const c of candidates) {
    const scene = byId.get(c.sceneId);
    const description = c.description.replace(/\s+/g, " ").trim();
    if (!scene || !description || !quoteInScene(c.quote, scene.elements)) {
      rejected++;
      continue;
    }
    const k = key(c.sceneId, description);
    if (seen.has(k)) {
      duplicates++;
      continue;
    }
    seen.add(k);
    accepted.push({ ...c, description, quote: c.quote.replace(/\s+/g, " ").trim() });
  }
  return { accepted, rejected, duplicates };
}
