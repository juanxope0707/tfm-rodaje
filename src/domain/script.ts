/**
 * Modelo de dominio de un guion. TypeScript puro: sin dependencias de framework.
 */

export type IntExt = "INT" | "EXT" | "INT/EXT";

/** Luz de la escena. SIN_DEFINIR cuando el encabezado no lo dice. */
export type TimeOfDay = "DIA" | "NOCHE" | "SIN_DEFINIR";

export type ElementKind = "action" | "character" | "parenthetical" | "dialogue" | "transition";

export interface ScriptElement {
  kind: ElementKind;
  /** Texto tal cual. Un párrafo de acción puede tener varias líneas separadas por "\n". */
  text: string;
}

export interface Scene {
  /** Posición en el guion, empezando en 1. */
  order: number;
  /** Número forzado en Fountain (#12A#), si lo hay. */
  number?: string;
  /** Encabezado original, sin el número. */
  heading: string;
  intExt: IntExt;
  /** Localización tal como la nombra el guion, normalizada en mayúsculas. */
  setName: string;
  timeOfDay: TimeOfDay;
  elements: ScriptElement[];
  /** Personajes con diálogo, sin extensiones, en orden de aparición y sin repetir. */
  speakingCharacters: string[];
}

export interface Script {
  titlePage: Record<string, string>;
  scenes: Scene[];
}
