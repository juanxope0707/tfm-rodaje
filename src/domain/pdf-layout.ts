import { isHeadingLine } from "./heading";

/**
 * Pasa el texto de un guion en PDF a Fountain (RF-01, ADR-003 y ADR-015). Un PDF no guarda párrafos ni
 * tipos de bloque: solo trozos de texto con su posición. Aquí se rehacen las líneas, se quitan los
 * números de página y los avisos de continuación, y se marcan las líneas en blanco y los bloques
 * para que el lector de Fountain reconozca encabezados, personajes, diálogos y acción.
 */

/** Un trozo de texto tal como lo da el PDF. Coordenadas en puntos, con el origen abajo a la izquierda. */
export interface PdfTextItem {
  text: string;
  x: number;
  y: number;
  width: number;
}

export interface PdfPage {
  items: PdfTextItem[];
}

interface Line {
  text: string;
  x: number;
  y: number;
  /** Hay hueco vertical (una línea en blanco) antes de esta línea. */
  gapBefore: boolean;
}

/** Trozos a menos de esta distancia vertical están en la misma línea. */
const SAME_LINE = 2;
/** Un hueco mayor que 1,5 veces el interlineado es una línea en blanco. */
const BLANK_FACTOR = 1.5;
/** Personajes y transiciones van sangrados bastante más que la acción (unos 2 cm o más). */
const CUE_INDENT = 60;
const DEFAULT_LINE_HEIGHT = 12;

const PAGE_NUMBER = /^\d+\.?$/;
const CONTINUATION = /^\(?\s*(CONTIN[UÚ]A|CONTINUED|CONTINUACI[OÓ]N|SIGUE|MORE|M[AÁ]S|CONT'D)\s*\)?:?$/i;
const SCENE_NUMBERS = /^(\d+[A-Z]?)\.?\s+(.+?)(?:\s+\1\.?)?$/;
const AUTHOR_LINE = /^(?:un |una )?(?:guion de|guión de|escrito por|escrita por|written by|by)\s*(.*)$/i;

function isUppercase(text: string): boolean {
  return /\p{L}/u.test(text) && text === text.toLocaleUpperCase("es");
}

function isHeading(text: string): boolean {
  return isUppercase(text) && isHeadingLine(text);
}

/** Junta los trozos de cada altura en una línea, de izquierda a derecha y con espacios en los huecos. */
function linesOf(page: PdfPage): Omit<Line, "gapBefore">[] {
  const items = page.items.filter((i) => i.text.trim() !== "").sort((a, b) => b.y - a.y || a.x - b.x);
  const groups: PdfTextItem[][] = [];
  for (const item of items) {
    const last = groups.at(-1);
    if (last && Math.abs(last[0].y - item.y) <= SAME_LINE) last.push(item);
    else groups.push([item]);
  }
  return groups.map((group) => {
    group.sort((a, b) => a.x - b.x);
    let text = group[0].text;
    for (let i = 1; i < group.length; i++) {
      const prev = group[i - 1];
      const gap = group[i].x - (prev.x + prev.width);
      text += (gap > 1 ? " " : "") + group[i].text;
    }
    return { text: text.trim().replace(/\s+/g, " "), x: group[0].x, y: group[0].y };
  });
}

/** Número de escena en los márgenes ("4A INT. BAR - NOCHE 4A") pasado a la forma de Fountain. */
function withSceneNumber(text: string): string {
  const match = SCENE_NUMBERS.exec(text);
  if (match && isHeading(match[2])) return `${match[2]} #${match[1]}#`;
  return text;
}

function mostCommonX(lines: { x: number }[]): number {
  const counts = new Map<number, number>();
  for (const line of lines) counts.set(Math.round(line.x), (counts.get(Math.round(line.x)) ?? 0) + 1);
  let best = 0;
  let bestCount = 0;
  for (const [x, count] of [...counts].sort((a, b) => a[0] - b[0])) {
    if (count > bestCount) [best, bestCount] = [x, count];
  }
  return best;
}

function titlePageOf(lines: Line[]): string {
  const meta = [`Title: ${lines[0].text}`];
  for (let i = 1; i < lines.length; i++) {
    const match = AUTHOR_LINE.exec(lines[i].text);
    if (!match) continue;
    const author = match[1] || lines[i + 1]?.text;
    if (author) meta.push(`Author: ${author}`);
    break;
  }
  return meta.join("\n");
}

function bodyOf(pages: Line[][], margin: number): string {
  const out: string[] = [];
  const blank = () => {
    if (out.length > 0 && out.at(-1) !== "") out.push("");
  };

  for (const page of pages) {
    blank();
    page.forEach((line, i) => {
      if (line.gapBefore) blank();
      const text = withSceneNumber(line.text);
      const next = page[i + 1];
      const startsBlock = out.length === 0 || out.at(-1) === "";

      if (isHeading(text.replace(/\s*#[^#]+#$/, ""))) {
        blank();
        out.push(text);
        blank();
      } else if (isUppercase(text) && line.x - margin >= CUE_INDENT && !text.endsWith(":") && !text.startsWith("(")) {
        // Personaje: Fountain lo reconoce con una línea en blanco antes y el diálogo pegado debajo
        blank();
        out.push(text);
      } else if (startsBlock && (isHeadingLine(text) || (isUppercase(text) && next && !next.gapBefore))) {
        // Acción que el lector tomaría por encabezado ("Interior en penumbra.") o por personaje
        // ("SILENCIO." con más acción debajo): se fuerza como acción con "!"
        out.push(`!${text}`);
      } else {
        out.push(text);
      }
    });
  }
  return out.join("\n").trim();
}

export function pdfToFountain(pdfPages: PdfPage[]): string {
  const raw = pdfPages.map((p) =>
    linesOf(p).filter((l) => !PAGE_NUMBER.test(l.text) && !CONTINUATION.test(l.text)),
  );

  const gaps = raw.flatMap((page) => page.slice(1).map((l, i) => page[i].y - l.y)).filter((d) => d > SAME_LINE);
  const lineHeight = gaps.length > 0 ? Math.min(...gaps) : DEFAULT_LINE_HEIGHT;

  const pages: Line[][] = raw
    .map((page) => page.map((l, i) => ({ ...l, gapBefore: i > 0 && page[i - 1].y - l.y > lineHeight * BLANK_FACTOR })))
    .filter((page) => page.length > 0);
  if (pages.length === 0) return "";

  // Portada: una primera página sin escenas cuando el resto del guion sí las tiene
  const hasHeading = (page: Line[]) => page.some((l) => isHeading(withSceneNumber(l.text).replace(/\s*#[^#]+#$/, "")));
  const withTitlePage = pages.length > 1 && !hasHeading(pages[0]) && pages.slice(1).some(hasHeading);
  const body = withTitlePage ? pages.slice(1) : pages;
  const margin = mostCommonX(body.flat());

  const text = bodyOf(body, margin);
  return withTitlePage ? `${titlePageOf(pages[0])}\n\n${text}` : text;
}

/** Letras que tiene el texto del PDF: si apenas hay, el PDF es una imagen escaneada. */
export function letterCount(pages: PdfPage[]): number {
  return pages.reduce(
    (total, page) => total + page.items.reduce((n, item) => n + (item.text.match(/\p{L}/gu)?.length ?? 0), 0),
    0,
  );
}
