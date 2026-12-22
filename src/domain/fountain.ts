import { isHeadingLine, normalizeKeyword, parseHeading } from "./heading";
import type { Scene, Script, ScriptElement, TimeOfDay } from "./script";

/**
 * Lector de guiones en Fountain (https://fountain.io), con las convenciones habituales en español.
 * Ver ADR-003 en docs/DISENO-TECNICO.md.
 */

const TITLE_PAGE_KEYS = new Set([
  "TITLE",
  "CREDIT",
  "AUTHOR",
  "AUTHORS",
  "SOURCE",
  "DRAFT DATE",
  "DATE",
  "CONTACT",
  "COPYRIGHT",
  "NOTES",
  "REVISION",
  "TITULO",
  "AUTOR",
  "AUTORA",
  "AUTORES",
  "GUION",
  "FECHA",
  "CONTACTO",
  "VERSION",
]);

// El guion lo escribe el usuario: estas funciones recorren el texto una sola vez. Con expresiones regulares
// como /\s*#…#\s*$/ un texto preparado tarda en proporción al cuadrado de su largo (ADR-003).

/** Quita los bloques entre dos marcas. Uno que no se cierra se queda como texto. */
function stripBlocks(text: string, open: string, close: string): string {
  let kept = "";
  let from = 0;
  for (;;) {
    const start = text.indexOf(open, from);
    const end = start === -1 ? -1 : text.indexOf(close, start + open.length);
    if (end === -1) return kept + text.slice(from);
    kept += text.slice(from, start);
    from = end + close.length;
  }
}

function stripNotesAndBoneyard(text: string): string {
  return stripBlocks(stripBlocks(text, "/*", "*/"), "[[", "]]");
}

/** Separa el número forzado del final: "INT. BAR - DÍA #12A#" da "INT. BAR - DÍA" y "12A". */
function splitSceneNumber(raw: string): { heading: string; number?: string } {
  const start = raw.lastIndexOf("#", raw.length - 2);
  const number = raw.slice(start + 1, -1);
  if (start === -1 || !raw.endsWith("#") || number === "" || /\s/.test(number)) return { heading: raw };
  return { heading: raw.slice(0, start).trim(), number };
}

/** Quita el último paréntesis del final, si lo hay: "ANA (V.O.)" pasa a "ANA". */
function stripExtension(cue: string): string {
  const name = cue.trimEnd();
  if (!name.endsWith(")")) return name;
  const open = name.indexOf("(", name.lastIndexOf(")", name.length - 2) + 1);
  return open === -1 ? name : name.slice(0, open).trimEnd();
}

function isBlank(line: string | undefined): boolean {
  return line === undefined || line.trim() === "";
}

function hasLetters(text: string): boolean {
  return /\p{L}/u.test(text);
}

function isUppercase(text: string): boolean {
  return hasLetters(text) && text === text.toLocaleUpperCase("es");
}

/** Quita marcas de Fountain y extensiones: "@ana (V.O.) ^" pasa a "ANA". */
export function normalizeCharacterName(cue: string): string {
  let name = cue.trim().replace(/^@/, "").replace(/\^$/, "").trim();
  for (let shorter = stripExtension(name); shorter !== name; shorter = stripExtension(name)) name = shorter;
  return name.replace(/\s+/g, " ").toLocaleUpperCase("es");
}

function readTitlePage(lines: string[]): { titlePage: Record<string, string>; bodyStart: number } {
  const titlePage: Record<string, string> = {};
  const first = /^([^:]+):\s*(.*)$/.exec(lines[0]);
  if (!first || !TITLE_PAGE_KEYS.has(normalizeKeyword(first[1]))) {
    return { titlePage, bodyStart: 0 };
  }

  let key = "";
  let i = 0;
  for (; i < lines.length && !isBlank(lines[i]); i++) {
    const pair = /^([^:\s][^:]*):\s*(.*)$/.exec(lines[i]);
    if (pair && !/^\s/.test(lines[i])) {
      key = pair[1].trim().toLowerCase();
      titlePage[key] = pair[2].trim();
    } else {
      // Línea con sangría: continúa el valor anterior.
      titlePage[key] = titlePage[key] ? `${titlePage[key]}\n${lines[i].trim()}` : lines[i].trim();
    }
  }
  return { titlePage, bodyStart: i };
}

function isTransition(line: string, prev: string | undefined, next: string | undefined): boolean {
  const t = line.trim();
  if (t.startsWith(">") && !t.endsWith("<")) return true;
  return isBlank(prev) && isBlank(next) && isUppercase(t) && /(TO|A):$/.test(t);
}

function isCharacterCue(line: string, prev: string | undefined, next: string | undefined): boolean {
  const t = line.trim();
  if (!isBlank(prev) || isBlank(next)) return false;
  if (t.startsWith("@")) return true;
  const name = stripExtension(t.replace(/\^$/, "")).trim();
  return isUppercase(name) && !t.startsWith("!");
}

function isIgnorable(t: string): boolean {
  // Secciones (#), sinopsis (=) y saltos de página (===) no son contenido rodable.
  return t.startsWith("#") || t.startsWith("=");
}

export function parseFountain(source: string): Script {
  const clean = stripNotesAndBoneyard(source.replace(/^﻿/, "").replace(/\r\n?/g, "\n"));
  const lines = clean.split("\n");
  const { titlePage, bodyStart } = readTitlePage(lines);

  const scenes: Scene[] = [];
  let current: Scene | null = null;
  let speakers = new Set<string>();
  let previousLight: TimeOfDay = "SIN_DEFINIR";

  const push = (element: ScriptElement) => current?.elements.push(element);

  for (let i = bodyStart; i < lines.length; i++) {
    const line = lines[i];
    const t = line.trim();
    if (t === "" || isIgnorable(t)) continue;

    const prev = i > bodyStart ? lines[i - 1] : undefined;
    const next = lines[i + 1];
    const forcedHeading = t.startsWith(".") && !t.startsWith("..");

    if (forcedHeading || (isBlank(prev) && isBlank(next) && isHeadingLine(t))) {
      const raw = forcedHeading ? t.slice(1).trim() : t;
      const { heading, number } = splitSceneNumber(raw);
      const parsed = parseHeading(heading, previousLight);
      previousLight = parsed.timeOfDay;
      current = {
        order: scenes.length + 1,
        ...(number ? { number } : {}),
        heading,
        ...parsed,
        elements: [],
        speakingCharacters: [],
      };
      scenes.push(current);
      speakers = new Set();
      continue;
    }

    if (isTransition(line, prev, next)) {
      push({ kind: "transition", text: t.replace(/^>\s*/, "") });
      continue;
    }

    if (isCharacterCue(line, prev, next)) {
      const name = normalizeCharacterName(t);
      push({ kind: "character", text: name });
      if (current && !speakers.has(name)) {
        speakers.add(name);
        current.speakingCharacters.push(name);
      }
      // El bloque de diálogo sigue hasta la siguiente línea en blanco.
      for (i = i + 1; i < lines.length && !isBlank(lines[i]); i++) {
        const d = lines[i].trim();
        const isParenthetical = d.startsWith("(") && d.endsWith(")");
        push({ kind: isParenthetical ? "parenthetical" : "dialogue", text: d });
      }
      continue;
    }

    // Acción: el párrafo sigue hasta la siguiente línea en blanco.
    const first = t.replace(/^!/, "");
    const centered = first.length > 1 && first.startsWith(">") && first.endsWith("<");
    const paragraph = [centered ? first.slice(1, -1).trim() : first];
    while (i + 1 < lines.length && !isBlank(lines[i + 1])) {
      i++;
      paragraph.push(lines[i].trim());
    }
    push({ kind: "action", text: paragraph.join("\n") });
  }

  return { titlePage, scenes };
}
