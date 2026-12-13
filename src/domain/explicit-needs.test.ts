import { describe, expect, it } from "vitest";
import { acceptExtracted, normalizeForQuote, quoteInScene, sceneText, type ExtractedNeed } from "./explicit-needs";
import type { ScriptElement } from "./script";

const cocina: ScriptElement[] = [
  { kind: "action", text: "Ana coge la taza de café.\nLa mira, fría." },
  { kind: "character", text: "ANA" },
  { kind: "dialogue", text: "Otra vez sin leche…" },
];
const calle: ScriptElement[] = [{ kind: "action", text: "Un perro ladra junto al “coche rojo” aparcado." }];

const escenas = [
  { id: "e1", elements: cocina },
  { id: "e2", elements: calle },
];

const need = (n: Partial<ExtractedNeed<string>>): ExtractedNeed<string> => ({
  sceneId: "e1",
  category: "attrezzo",
  description: "Taza de café",
  quote: "Ana coge la taza de café",
  ...n,
});

describe("normalizeForQuote", () => {
  it("ignora mayúsculas, espacios, saltos de línea y comillas o guiones tipográficos", () => {
    expect(normalizeForQuote("  La  MIRA,\n fría  ")).toBe("la mira, fría");
    expect(normalizeForQuote("“coche rojo” — ‘ya’")).toBe('"coche rojo" - \'ya\'');
    expect(normalizeForQuote("Otra vez sin leche…")).toBe("otra vez sin leche...");
  });

  it("une las tildes escritas en dos caracteres con las escritas en uno", () => {
    expect(normalizeForQuote("café")).toBe(normalizeForQuote("café"));
  });
});

describe("sceneText", () => {
  it("junta todo el texto de la escena, línea a línea", () => {
    expect(sceneText(cocina)).toBe("Ana coge la taza de café.\nLa mira, fría.\nANA\nOtra vez sin leche…");
  });
});

describe("quoteInScene", () => {
  it("encuentra la frase tal cual, aunque cruce un salto de línea", () => {
    expect(quoteInScene("Ana coge la taza de café.", cocina)).toBe(true);
    expect(quoteInScene("café. La mira", cocina)).toBe(true);
  });

  it("acepta comillas tipográficas y puntuación sobrante en los extremos", () => {
    expect(quoteInScene('"coche rojo"', calle)).toBe(true);
    expect(quoteInScene("«junto al coche rojo aparcado»", calle)).toBe(false);
    expect(quoteInScene("— Un perro ladra —", calle)).toBe(true);
  });

  it("también vale lo que se dice en un diálogo", () => {
    expect(quoteInScene("sin leche", cocina)).toBe(true);
  });

  it("rechaza lo que no está en la escena, las frases vacías y las de pura puntuación", () => {
    expect(quoteInScene("Ana coge una pistola", cocina)).toBe(false);
    expect(quoteInScene("Un perro ladra", cocina)).toBe(false);
    expect(quoteInScene("   ", cocina)).toBe(false);
    expect(quoteInScene("...", cocina)).toBe(false);
  });
});

describe("acceptExtracted", () => {
  it("se queda con las que citan una frase que existe en su escena", () => {
    const r = acceptExtracted([need({}), need({ sceneId: "e2", category: "animales", description: "Perro", quote: "Un perro ladra" })], escenas, []);
    expect(r.accepted.map((n) => n.description)).toEqual(["Taza de café", "Perro"]);
    expect(r.rejected).toBe(0);
  });

  it("descarta las que se inventan la frase o la sacan de otra escena", () => {
    const r = acceptExtracted(
      [
        need({ description: "Pistola", quote: "Ana saca una pistola" }),
        need({ description: "Perro", quote: "Un perro ladra" }),
        need({ sceneId: "no-existe" }),
      ],
      escenas,
      [],
    );
    expect(r.accepted).toEqual([]);
    expect(r.rejected).toBe(3);
  });

  it("descarta descripciones vacías y limpia los espacios de las buenas", () => {
    const r = acceptExtracted([need({ description: "   " }), need({ description: "  Taza   de café " })], escenas, []);
    expect(r.accepted.map((n) => n.description)).toEqual(["Taza de café"]);
    expect(r.rejected).toBe(1);
  });

  it("no repite lo que ya está en la escena ni lo que sale dos veces", () => {
    const r = acceptExtracted(
      [need({}), need({ description: "taza de CAFÉ" }), need({ description: "Leche", quote: "sin leche" })],
      escenas,
      [{ sceneId: "e1", description: "Leche" }],
    );
    expect(r.accepted.map((n) => n.description)).toEqual(["Taza de café"]);
    expect(r.duplicates).toBe(2);
    expect(r.rejected).toBe(0);
  });

  it("la misma cosa en otra escena sí cuenta", () => {
    const r = acceptExtracted([need({ sceneId: "e2", quote: "perro" })], escenas, [{ sceneId: "e1", description: "Taza de café" }]);
    expect(r.accepted).toHaveLength(1);
  });

  it("guarda la cita recortada y sin espacios de sobra", () => {
    const r = acceptExtracted([need({ quote: "  Ana coge\n la taza de café.  " })], escenas, []);
    expect(r.accepted[0].quote).toBe("Ana coge la taza de café.");
  });
});
