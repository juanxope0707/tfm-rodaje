import { extractTextItems, getDocumentProxy } from "unpdf";
import type { PdfContent, PdfReader } from "@/application/guion-pdf";

/**
 * Adaptador del puerto PdfReader con unpdf, que lleva una versión de PDF.js sin dependencias nativas
 * y funciona en el servidor y en Vercel (ADR-015). Solo lee texto: no ejecuta nada del PDF.
 */
export class LectorPdfUnpdf implements PdfReader {
  async read(bytes: Uint8Array, maxPages: number): Promise<PdfContent> {
    // PDF.js se queda con el búfer que recibe: se le pasa una copia
    const pdf = await getDocumentProxy(bytes.slice(), { verbosity: 0 });
    try {
      if (pdf.numPages > maxPages) return { pageCount: pdf.numPages, pages: null };
      const { items } = await extractTextItems(pdf);
      return {
        pageCount: pdf.numPages,
        pages: items.map((page) => ({
          items: page.map((item) => ({ text: item.str, x: item.x, y: item.y, width: item.width })),
        })),
      };
    } finally {
      await pdf.loadingTask.destroy();
    }
  }
}
