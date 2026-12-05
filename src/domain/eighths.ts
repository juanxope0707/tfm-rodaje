import type { Scene, ScriptElement } from "./script";

/**
 * Duración de las escenas en octavos de página (ADR-004).
 * Simula la maqueta estándar de guion en Courier 12 para estimar cuántas líneas ocupa cada escena.
 */

export const LINES_PER_PAGE = 55;

const WIDTH: Record<"action" | "dialogue" | "parenthetical", number> = {
  action: 61,
  dialogue: 35,
  parenthetical: 30,
};

/** Líneas que ocupa un texto al partirlo por palabras en un ancho dado. */
export function wrappedLineCount(text: string, width: number): number {
  let lines = 0;
  for (const paragraph of text.split("\n")) {
    let used = 0;
    let count = 1;
    for (const word of paragraph.split(/\s+/).filter(Boolean)) {
      // Una palabra más larga que el ancho ocupa varias líneas por sí sola.
      const chunks = Math.ceil(word.length / width);
      if (chunks > 1) {
        count += used === 0 ? chunks - 1 : chunks;
        used = word.length - (chunks - 1) * width;
        continue;
      }
      const needed = used === 0 ? word.length : used + 1 + word.length;
      if (needed > width) {
        count++;
        used = word.length;
      } else {
        used = needed;
      }
    }
    lines += count;
  }
  return lines;
}

function elementLines(element: ScriptElement): number {
  switch (element.kind) {
    case "action":
      return wrappedLineCount(element.text, WIDTH.action);
    case "dialogue":
      return wrappedLineCount(element.text, WIDTH.dialogue);
    case "parenthetical":
      return wrappedLineCount(element.text, WIDTH.parenthetical);
    case "character":
    case "transition":
      return 1;
  }
}

/** Acción, personaje y transición empiezan bloque y llevan una línea en blanco delante. */
function startsBlock(element: ScriptElement): boolean {
  return element.kind === "action" || element.kind === "character" || element.kind === "transition";
}

/** Líneas que ocupa la escena: línea en blanco y encabezado, y luego cada bloque. */
export function sceneLineCount(scene: Pick<Scene, "elements">): number {
  let lines = 2;
  for (const element of scene.elements) {
    lines += elementLines(element) + (startsBlock(element) ? 1 : 0);
  }
  return lines;
}

/** Octavos de página de la escena, con un mínimo de 1/8. */
export function sceneEighths(scene: Pick<Scene, "elements">): number {
  return Math.max(1, Math.round((sceneLineCount(scene) * 8) / LINES_PER_PAGE));
}

/** Formato del oficio: 3/8, 1, 1 4/8. Los octavos no se simplifican (4/8, no 1/2). */
export function formatEighths(eighths: number): string {
  if (!Number.isInteger(eighths) || eighths < 0) {
    throw new RangeError(`Octavos no válidos: ${eighths}`);
  }
  const pages = Math.floor(eighths / 8);
  const rest = eighths % 8;
  if (rest === 0) return String(pages);
  return pages === 0 ? `${rest}/8` : `${pages} ${rest}/8`;
}
