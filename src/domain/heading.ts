import type { IntExt, TimeOfDay } from "./script";

/**
 * Prefijos de encabezado de escena admitidos (Fountain y su uso habitual en español).
 * Van de más largo a más corto para que "INTERIOR" no se lea como "INT".
 */
const HEADING_PREFIX =
  /^(INT\.?\s*\/\s*EXT|EXT\.?\s*\/\s*INT|I\/E|INTERIOR|EXTERIOR|INT|EXT|EST)(?:\.|\s)\s*/i;

const NIGHT_WORDS = new Set(["NOCHE", "NIGHT"]);

const DAY_WORDS = new Set([
  "DIA",
  "DAY",
  "MANANA",
  "MORNING",
  "TARDE",
  "AFTERNOON",
  "MEDIODIA",
  "AMANECER",
  "DAWN",
  "ATARDECER",
  "ANOCHECER",
  "DUSK",
]);

/** Indican que la escena sigue a la anterior: hereda su luz. */
const CONTINUOUS_WORDS = new Set([
  "CONTINUO",
  "CONTINUA",
  "CONTINUACION",
  "CONTINUOUS",
  "MAS TARDE",
  "LATER",
  "MOMENTOS DESPUES",
  "MOMENTS LATER",
  "MISMO MOMENTO",
]);

/** Se aplica con los espacios ya juntos: así un encabezado con miles de espacios no lo atasca (ADR-003). */
const SEGMENT_SEPARATOR = / [-–—] /;

function splitSegments(text: string): string[] {
  return text.replace(/\s+/g, " ").split(SEGMENT_SEPARATOR).map((s) => s.trim());
}

export interface ParsedHeading {
  intExt: IntExt;
  setName: string;
  timeOfDay: TimeOfDay;
}

/** Quita tildes y pasa a mayúsculas para comparar palabras clave. */
export function normalizeKeyword(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toUpperCase()
    .trim();
}

export function isHeadingLine(line: string): boolean {
  return HEADING_PREFIX.test(line.trim());
}

function toIntExt(prefix: string): IntExt {
  const p = normalizeKeyword(prefix).replace(/[.\s]/g, "");
  if (p.includes("/")) return "INT/EXT";
  return p.startsWith("INT") ? "INT" : "EXT";
}

function toTimeOfDay(segment: string, previous: TimeOfDay): TimeOfDay | null {
  const word = normalizeKeyword(segment);
  if (NIGHT_WORDS.has(word)) return "NOCHE";
  if (DAY_WORDS.has(word)) return "DIA";
  if (CONTINUOUS_WORDS.has(word)) return previous;
  return null;
}

/**
 * Lee un encabezado como "INT. CASA DE ANA - COCINA - NOCHE".
 * @param previous luz de la escena anterior, para resolver "CONTINUO" o "MÁS TARDE".
 */
export function parseHeading(heading: string, previous: TimeOfDay = "SIN_DEFINIR"): ParsedHeading {
  const trimmed = heading.trim();
  const match = HEADING_PREFIX.exec(trimmed);
  const prefix = match ? match[1] : "INT";
  const rest = match ? trimmed.slice(match[0].length) : trimmed;

  const segments = splitSegments(rest).filter(Boolean);
  let timeOfDay: TimeOfDay = "SIN_DEFINIR";
  if (segments.length > 1) {
    const resolved = toTimeOfDay(segments[segments.length - 1], previous);
    if (resolved !== null) {
      timeOfDay = resolved;
      segments.pop();
    }
  }

  const setName = segments.join(" - ").toUpperCase();
  return { intExt: toIntExt(prefix), setName: setName || "SIN LOCALIZACIÓN", timeOfDay };
}

/**
 * Propone el sitio real de una localización del guion: lo que va antes del primer guion.
 * "CASA DE ANA - COCINA" y "CASA DE ANA - SALÓN" proponen "CASA DE ANA".
 */
export function suggestPlace(setName: string): string {
  return splitSegments(setName)[0];
}
