import { letterCount, pdfToFountain, type PdfPage } from "@/domain/pdf-layout";

/**
 * Guion en PDF con texto (RF-01, ADR-015). Comprueba el fichero antes de procesarlo, lee el texto con
 * el puerto PdfReader y lo pasa a Fountain con el dominio. Un PDF escaneado se rechaza explicando por qué.
 */

// ── Puerto ──────────────────────────────────────────────────────────────────

export interface PdfContent {
  pageCount: number;
  /** Solo viene si el PDF no pasa de las páginas pedidas: uno más largo no se llega a leer. */
  pages: PdfPage[] | null;
}

export interface PdfReader {
  /** Falla si el PDF está dañado o protegido con contraseña. */
  read(bytes: Uint8Array, maxPages: number): Promise<PdfContent>;
}

// ── Caso de uso ─────────────────────────────────────────────────────────────

export const MAX_PDF_BYTES = 5_000_000;
export const MAX_PDF_PAGES = 40;
/** Por debajo de esto el PDF no tiene texto que leer: son imágenes de las páginas. */
const MIN_LETTERS_PER_PAGE = 20;

export type PdfScriptResult = { ok: true; source: string } | { ok: false; error: string };

const PDF_SIGNATURE = [0x25, 0x50, 0x44, 0x46, 0x2d]; // "%PDF-"

export function looksLikePdf(bytes: Uint8Array): boolean {
  return PDF_SIGNATURE.every((b, i) => bytes[i] === b);
}

export async function scriptFromPdf(reader: PdfReader, bytes: Uint8Array): Promise<PdfScriptResult> {
  if (bytes.length > MAX_PDF_BYTES) {
    return { ok: false, error: "El PDF pasa de 5 MB. El guion de un corto ocupa mucho menos: expórtalo sin imágenes." };
  }
  if (!looksLikePdf(bytes)) return { ok: false, error: "El archivo no es un PDF aunque lo diga su nombre." };

  let content: PdfContent;
  try {
    content = await reader.read(bytes, MAX_PDF_PAGES);
  } catch {
    return { ok: false, error: "No se puede abrir el PDF: puede estar dañado o protegido con contraseña." };
  }
  if (!content.pages || content.pageCount > MAX_PDF_PAGES) {
    return {
      ok: false,
      error: `El PDF tiene ${content.pageCount} páginas. La app está pensada para cortos: como mucho ${MAX_PDF_PAGES}.`,
    };
  }
  if (letterCount(content.pages) < MIN_LETTERS_PER_PAGE * Math.max(content.pageCount, 1)) {
    return {
      ok: false,
      error:
        "Este PDF no tiene texto que leer: parece escaneado, con cada página guardada como una imagen. " +
        "Exporta el guion a PDF desde tu programa de escritura (o a Fountain) y súbelo de nuevo.",
    };
  }
  return { ok: true, source: pdfToFountain(content.pages) };
}
