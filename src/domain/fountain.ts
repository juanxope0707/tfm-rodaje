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

const SCENE_NUMBER = /\s*#([^#\s]+)#\s*$/;
const CHARACTER_EXTENSION = /\s*\([^)]*\)\s*$/;

function stripNotesAndBoneyard(text: string): string {
  return text.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\[\[[\s\S]*?\]\]/g, "");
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
  while (CHARACTER_EXTENSION.test(name)) name = name.replace(CHARACTER_EXTENSION, "").trim();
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
      titlePage[key] = [titlePage[key], lines[i].trim()].filter(Boolean).join("\n");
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
  const name = t.replace(/\^$/, "").replace(CHARACTER_EXTENSION, "").trim();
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
      const number = SCENE_NUMBER.exec(raw)?.[1];
      const heading = raw.replace(SCENE_NUMBER, "").trim();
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
      continue;
    }

    if (isTransition(line, prev, next)) {
      push({ kind: "transition", text: t.replace(/^>\s*/, "") });
      continue;
    }

    if (isCharacterCue(line, prev, next)) {
      const name = normalizeCharacterName(t);
      push({ kind: "character", text: name });
      if (current && !current.speakingCharacters.includes(name)) {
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
    const paragraph = [t.replace(/^!/, "").replace(/^>\s*(.*?)\s*<$/, "$1")];
    while (i + 1 < lines.length && !isBlank(lines[i + 1])) {
      i++;
      paragraph.push(lines[i].trim());
    }
    push({ kind: "action", text: paragraph.join("\n") });
  }

  return { titlePage, scenes };
}
