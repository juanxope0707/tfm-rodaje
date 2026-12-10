import { describe, expect, it } from "vitest";
import type { PdfPage } from "@/domain/pdf-layout";
import { MAX_PDF_BYTES, MAX_PDF_PAGES, scriptFromPdf, type PdfContent, type PdfReader } from "./guion-pdf";

const PDF = new TextEncoder().encode("%PDF-1.7\n...");

const PAGINA: PdfPage = {
  items: [
    { text: "INT. BAR EL FARO - NOCHE", x: 108, y: 760, width: 170 },
    { text: "Ramón seca los vasos. No queda nadie en la barra.", x: 108, y: 736, width: 350 },
  ],
};

/** Doble del lector: devuelve lo que se le diga y apunta con qué límite de páginas lo llamaron. */
class LectorFalso implements PdfReader {
  limite?: number;
  constructor(private readonly respuesta: PdfContent | Error) {}
  async read(_bytes: Uint8Array, maxPages: number) {
    this.limite = maxPages;
    if (this.respuesta instanceof Error) throw this.respuesta;
    return this.respuesta;
  }
}

describe("scriptFromPdf", () => {
  it("pasa a Fountain un PDF con texto", async () => {
    const lector = new LectorFalso({ pageCount: 1, pages: [PAGINA] });
    const result = await scriptFromPdf(lector, PDF);
    expect(result).toEqual({
      ok: true,
      source: "INT. BAR EL FARO - NOCHE\n\nRamón seca los vasos. No queda nadie en la barra.",
    });
    expect(lector.limite).toBe(MAX_PDF_PAGES);
  });

  it("rechaza un PDF escaneado explicando por qué", async () => {
    const result = await scriptFromPdf(new LectorFalso({ pageCount: 3, pages: [{ items: [] }, PAGINA, { items: [] }] }), PDF);
    expect(result.ok).toBe(false);
    expect(!result.ok && result.error).toMatch(/escaneado/);
  });

  it("rechaza un PDF de más páginas de las permitidas sin leer su texto", async () => {
    const result = await scriptFromPdf(new LectorFalso({ pageCount: 120, pages: null }), PDF);
    expect(result).toEqual({ ok: false, error: expect.stringMatching(/120 páginas/) });
  });

  it("rechaza un fichero demasiado grande antes de abrirlo", async () => {
    const lector = new LectorFalso({ pageCount: 1, pages: [PAGINA] });
    const grande = new Uint8Array(MAX_PDF_BYTES + 1);
    grande.set(PDF);
    expect(await scriptFromPdf(lector, grande)).toEqual({ ok: false, error: expect.stringMatching(/5 MB/) });
    expect(lector.limite).toBeUndefined();
  });

  it("mira el contenido y no solo la extensión", async () => {
    const lector = new LectorFalso({ pageCount: 1, pages: [PAGINA] });
    const result = await scriptFromPdf(lector, new TextEncoder().encode("INT. BAR - NOCHE"));
    expect(result).toEqual({ ok: false, error: expect.stringMatching(/no es un PDF/) });
    expect(lector.limite).toBeUndefined();
  });

  it("explica que no se puede abrir un PDF dañado o con contraseña", async () => {
    const result = await scriptFromPdf(new LectorFalso(new Error("PasswordException")), PDF);
    expect(result).toEqual({ ok: false, error: expect.stringMatching(/contraseña/) });
  });
});
