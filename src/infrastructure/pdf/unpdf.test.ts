import { describe, expect, it } from "vitest";
import { scriptFromPdf } from "@/application/guion-pdf";
import { parseFountain } from "@/domain/fountain";
import { crearPdf, type LineaPdf } from "./pdf-de-prueba";
import { LectorPdfUnpdf } from "./unpdf";

const PORTADA: LineaPdf[] = [
  [220, 520, "EL ÚLTIMO TRANVÍA"],
  [250, 480, "Guion de Marta Gil"],
];

const ESCENAS: LineaPdf[] = [
  [520, 800, "2."],
  [70, 760, "1"],
  [108, 760, "INT. COCHERAS DEL TRANVÍA - NOCHE"],
  [520, 760, "1"],
  [108, 736, "Ramón apaga las luces del tranvía 14. Lleva la gorra torcida."],
  [252, 712, "RAMÓN"],
  [223, 700, "(a nadie)"],
  [180, 688, "Último viaje, compañero."],
  [430, 664, "CORTE A:"],
  [70, 640, "2"],
  [108, 640, "EXT. PARADA DE LA PLAZA - NOCHE"],
  [520, 640, "2"],
  [108, 616, "Elena espera bajo la marquesina."],
];

describe("LectorPdfUnpdf", () => {
  it("lee un PDF con texto y el guion sale con sus escenas, personajes y portada", async () => {
    const result = await scriptFromPdf(new LectorPdfUnpdf(), crearPdf([PORTADA, ESCENAS]));
    expect(result.ok).toBe(true);

    const script = parseFountain(result.ok ? result.source : "");
    expect(script.titlePage).toEqual({ title: "EL ÚLTIMO TRANVÍA", author: "Marta Gil" });
    expect(script.scenes.map((s) => [s.number, s.heading, s.timeOfDay])).toEqual([
      ["1", "INT. COCHERAS DEL TRANVÍA - NOCHE", "NOCHE"],
      ["2", "EXT. PARADA DE LA PLAZA - NOCHE", "NOCHE"],
    ]);
    expect(script.scenes[0].speakingCharacters).toEqual(["RAMÓN"]);
    expect(script.scenes[0].elements).toContainEqual({ kind: "dialogue", text: "Último viaje, compañero." });
  });

  it("un PDF de páginas sin texto se rechaza como escaneado", async () => {
    const result = await scriptFromPdf(new LectorPdfUnpdf(), crearPdf([[], []]));
    expect(result).toEqual({ ok: false, error: expect.stringMatching(/escaneado/) });
  });

  it("cuenta las páginas sin leer el texto de un PDF demasiado largo", async () => {
    const content = await new LectorPdfUnpdf().read(crearPdf([[], [], []]), 2);
    expect(content).toEqual({ pageCount: 3, pages: null });
  });

  it("un PDF roto no se puede abrir", async () => {
    const roto = new TextEncoder().encode("%PDF-1.4\nesto no es un pdf");
    expect(await scriptFromPdf(new LectorPdfUnpdf(), roto)).toEqual({
      ok: false,
      error: expect.stringMatching(/dañado/),
    });
  });
});
