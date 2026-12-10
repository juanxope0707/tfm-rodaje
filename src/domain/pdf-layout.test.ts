import { describe, expect, it } from "vitest";
import { parseFountain } from "./fountain";
import { letterCount, pdfToFountain, type PdfPage, type PdfTextItem } from "./pdf-layout";

/**
 * Maqueta estándar de guion en un A4 de 842 puntos de alto (Courier 12, 12 pt por línea):
 * acción a 108 pt del borde, diálogo a 180, acotación a 223, personaje a 252 y transición a 430.
 */
const X = { accion: 108, dialogo: 180, acotacion: 223, personaje: 252, transicion: 430, numeroDcha: 520 };
const ANCHO_LETRA = 7.2;

/** Escribe una página: cada fila es [margen, texto] y una fila vacía deja una línea en blanco. */
function pagina(filas: ([number, string] | null)[], arriba = 760): PdfPage {
  const items: PdfTextItem[] = [];
  filas.forEach((fila, i) => {
    if (!fila) return;
    const [x, text] = fila;
    items.push({ text, x, y: arriba - i * 12, width: text.length * ANCHO_LETRA });
  });
  return { items };
}

const ESCENA: ([number, string] | null)[] = [
  [X.accion, "INT. CASA DE ANA - COCINA - NOCHE"],
  null,
  [X.accion, "Ana coge la taza de café. Está fría."],
  [X.accion, "La deja en el fregadero."],
  null,
  [X.personaje, "ANA"],
  [X.acotacion, "(en voz baja)"],
  [X.dialogo, "Otra vez tarde."],
  null,
  [X.transicion, "CORTE A:"],
  null,
  [X.accion, "EXT. CALLE MAYOR - DÍA"],
  null,
  [X.accion, "Pasa el tranvía."],
];

describe("pdfToFountain", () => {
  it("convierte una página de guion en Fountain que el lector entiende", () => {
    const fountain = pdfToFountain([pagina(ESCENA)]);
    const script = parseFountain(fountain);

    expect(script.scenes.map((s) => s.heading)).toEqual(["INT. CASA DE ANA - COCINA - NOCHE", "EXT. CALLE MAYOR - DÍA"]);
    expect(script.scenes[0].speakingCharacters).toEqual(["ANA"]);
    expect(script.scenes[0].elements).toEqual([
      { kind: "action", text: "Ana coge la taza de café. Está fría.\nLa deja en el fregadero." },
      { kind: "character", text: "ANA" },
      { kind: "parenthetical", text: "(en voz baja)" },
      { kind: "dialogue", text: "Otra vez tarde." },
      { kind: "transition", text: "CORTE A:" },
    ]);
  });

  it("junta los trozos de una misma línea en orden y con espacios donde hay hueco", () => {
    const page: PdfPage = {
      items: [
        { text: "café.", x: 108 + 12 * ANCHO_LETRA, y: 700, width: 5 * ANCHO_LETRA },
        { text: "Ana coge el", x: 108, y: 700.4, width: 11 * ANCHO_LETRA },
        { text: "Tom", x: 108, y: 688, width: 3 * ANCHO_LETRA },
        { text: "a.", x: 108 + 3 * ANCHO_LETRA, y: 688, width: 2 * ANCHO_LETRA },
        { text: "   ", x: 300, y: 688, width: 3 * ANCHO_LETRA },
      ],
    };
    expect(pdfToFountain([page])).toBe("Ana coge el café.\nToma.");
  });

  it("quita números de página, avisos de continuación y (MÁS)", () => {
    const page = pagina([
      [X.numeroDcha, "2."],
      null,
      [X.accion, "(CONTINÚA)"],
      [X.accion, "CONTINUED:"],
      [X.personaje, "ANA"],
      [X.dialogo, "Ya voy."],
      [X.personaje, "(MORE)"],
      null,
      [X.accion, "Sale."],
      null,
      [X.numeroDcha, "3"],
    ]);
    expect(pdfToFountain([page])).toBe("ANA\nYa voy.\n\nSale.");
  });

  it("lee el número de escena de los márgenes", () => {
    const fountain = pdfToFountain([
      pagina([[X.accion - 40, "12"], null, [X.accion, "Nada."]]),
      {
        items: [
          { text: "4A", x: 70, y: 760, width: 14 },
          { text: "INT. BAR EL FARO - NOCHE", x: X.accion, y: 760, width: 170 },
          { text: "4A", x: X.numeroDcha, y: 760, width: 14 },
          { text: "7.", x: 70, y: 736, width: 14 },
          { text: "EXT. PLAYA - DÍA", x: X.accion, y: 736, width: 120 },
        ],
      },
    ]);
    const script = parseFountain(fountain);
    expect(script.scenes.map((s) => [s.number, s.heading])).toEqual([
      ["4A", "INT. BAR EL FARO - NOCHE"],
      ["7", "EXT. PLAYA - DÍA"],
    ]);
  });

  it("separa el encabezado aunque el PDF no deje línea en blanco", () => {
    const script = parseFountain(
      pdfToFountain([pagina([[X.accion, "Entra."], [X.accion, "INT. BAR - NOCHE"], [X.accion, "Pide un café."]])]),
    );
    expect(script.scenes).toHaveLength(1);
    expect(script.scenes[0].elements).toEqual([{ kind: "action", text: "Pide un café." }]);
  });

  it("no confunde con un encabezado una frase de acción que empieza por Interior", () => {
    const script = parseFountain(
      pdfToFountain([pagina([[X.accion, "INT. BAR - NOCHE"], null, [X.accion, "Interior en penumbra."]])]),
    );
    expect(script.scenes).toHaveLength(1);
  });

  it("una línea en mayúsculas en el margen de acción sigue siendo acción", () => {
    const script = parseFountain(
      pdfToFountain([
        pagina([[X.accion, "INT. BAR - NOCHE"], null, [X.accion, "SILENCIO TOTAL."], [X.accion, "Nadie se mueve."]]),
      ]),
    );
    expect(script.scenes[0].elements).toEqual([{ kind: "action", text: "SILENCIO TOTAL.\nNadie se mueve." }]);
    expect(script.scenes[0].speakingCharacters).toEqual([]);
  });

  it("un personaje pegado a la línea anterior se separa para que se lea como personaje", () => {
    const script = parseFountain(
      pdfToFountain([
        pagina([[X.accion, "INT. BAR - NOCHE"], null, [X.accion, "Entra Ramón."], [X.personaje, "RAMÓN"], [X.dialogo, "Hola."]]),
      ]),
    );
    expect(script.scenes[0].speakingCharacters).toEqual(["RAMÓN"]);
  });

  it("deja una línea en blanco entre páginas", () => {
    const fountain = pdfToFountain([pagina([[X.accion, "Uno."]]), pagina([[X.accion, "Dos."]])]);
    expect(fountain).toBe("Uno.\n\nDos.");
  });

  it("convierte una portada sin escenas en título y autor", () => {
    const portada = pagina([
      [250, "EL ÚLTIMO TRANVÍA"],
      null,
      null,
      [270, "Escrito por"],
      null,
      [260, "Marta Gil"],
      null,
      null,
      [X.accion, "marta@example.com"],
    ]);
    const script = parseFountain(pdfToFountain([portada, pagina(ESCENA)]));
    expect(script.titlePage).toEqual({ title: "EL ÚLTIMO TRANVÍA", author: "Marta Gil" });
    expect(script.scenes).toHaveLength(2);
  });

  it("lee el autor en la misma línea que 'guion de'", () => {
    const portada = pagina([[250, "MAREA BAJA"], null, [250, "Guion de Pablo Ruiz"]]);
    expect(parseFountain(pdfToFountain([portada, pagina(ESCENA)])).titlePage).toEqual({
      title: "MAREA BAJA",
      author: "Pablo Ruiz",
    });
  });

  it("salta las líneas de la portada que no son el autor", () => {
    const portada = pagina([[250, "MAREA BAJA"], null, [250, "Un cortometraje"], null, [250, "Escrito por"], [250, "Pablo Ruiz"]]);
    expect(parseFountain(pdfToFountain([portada, pagina(ESCENA)])).titlePage).toEqual({
      title: "MAREA BAJA",
      author: "Pablo Ruiz",
    });
  });

  it("si 'Escrito por' es lo último de la portada, no hay autor", () => {
    const portada = pagina([[250, "MAREA BAJA"], null, [250, "Escrito por"]]);
    expect(parseFountain(pdfToFountain([portada, pagina(ESCENA)])).titlePage).toEqual({ title: "MAREA BAJA" });
  });

  it("una portada sin autor solo da el título", () => {
    const portada = pagina([[250, "MAREA BAJA"]]);
    expect(parseFountain(pdfToFountain([portada, pagina(ESCENA)])).titlePage).toEqual({ title: "MAREA BAJA" });
  });

  it("si la primera página ya tiene escenas no inventa portada", () => {
    expect(parseFountain(pdfToFountain([pagina(ESCENA)])).titlePage).toEqual({});
  });

  it("ignora páginas vacías y no devuelve nada si no hay texto", () => {
    expect(pdfToFountain([{ items: [] }, { items: [] }])).toBe("");
    expect(pdfToFountain([])).toBe("");
  });
});

describe("letterCount", () => {
  it("cuenta solo letras, no espacios, números ni signos", () => {
    expect(letterCount([pagina([[X.accion, "Año 1 · ¡ya!"]]), { items: [] }])).toBe(5);
  });
});
