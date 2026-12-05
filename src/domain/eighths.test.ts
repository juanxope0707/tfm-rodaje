import { describe, expect, it } from "vitest";
import { formatEighths, LINES_PER_PAGE, sceneEighths, sceneLineCount, wrappedLineCount } from "./eighths";
import type { ScriptElement } from "./script";

describe("wrappedLineCount", () => {
  it("cuenta una línea si el texto cabe", () => {
    expect(wrappedLineCount("Ana coge la taza.", 61)).toBe(1);
  });

  it("parte por palabras al llegar al ancho", () => {
    expect(wrappedLineCount("uno dos tres", 7)).toBe(2);
    expect(wrappedLineCount("uno dos", 7)).toBe(1);
  });

  it("cuenta cada línea del párrafo por separado", () => {
    expect(wrappedLineCount("primera\nsegunda", 61)).toBe(2);
  });

  it("parte una palabra más larga que el ancho", () => {
    expect(wrappedLineCount("abcdefghij", 4)).toBe(3);
    expect(wrappedLineCount("ab abcdefghij", 4)).toBe(4);
    expect(wrappedLineCount("abcdefghij ab", 4)).toBe(4);
  });

  it("un texto vacío ocupa una línea", () => {
    expect(wrappedLineCount("", 61)).toBe(1);
  });
});

describe("sceneLineCount", () => {
  it("una escena vacía ocupa la línea en blanco y el encabezado", () => {
    expect(sceneLineCount({ elements: [] })).toBe(2);
  });

  it("suma una línea en blanco antes de cada bloque, pero no dentro del diálogo", () => {
    const elements: ScriptElement[] = [
      { kind: "action", text: "Ana entra." },
      { kind: "character", text: "ANA" },
      { kind: "parenthetical", text: "(seria)" },
      { kind: "dialogue", text: "Hola." },
      { kind: "transition", text: "CORTE A:" },
    ];
    // 2 + (1+1) + (1+1) + 1 + 1 + (1+1)
    expect(sceneLineCount({ elements })).toBe(10);
  });

  it("parte el diálogo más estrecho que la acción", () => {
    const text = "palabra ".repeat(6).trim(); // 47 caracteres
    expect(sceneLineCount({ elements: [{ kind: "action", text }] })).toBe(4);
    expect(sceneLineCount({ elements: [{ kind: "dialogue", text }] })).toBe(4);
    expect(sceneLineCount({ elements: [{ kind: "parenthetical", text }] })).toBe(4);
  });
});

describe("sceneEighths", () => {
  it("una escena muy corta dura como mínimo 1/8", () => {
    expect(sceneEighths({ elements: [] })).toBe(1);
  });

  it("una página llena son 8 octavos", () => {
    const lines = Array.from({ length: LINES_PER_PAGE - 3 }, () => "línea").join("\n");
    expect(sceneEighths({ elements: [{ kind: "action", text: lines }] })).toBe(8);
  });

  it("media página son 4 octavos", () => {
    const lines = Array.from({ length: 24 }, () => "línea").join("\n");
    // 2 + 1 + 24 = 27 líneas -> 27 * 8 / 55 = 3,9 -> 4
    expect(sceneEighths({ elements: [{ kind: "action", text: lines }] })).toBe(4);
  });
});

describe("formatEighths", () => {
  it.each([
    [1, "1/8"],
    [4, "4/8"],
    [8, "1"],
    [12, "1 4/8"],
    [16, "2"],
    [0, "0"],
  ])("%i octavos se escriben %s", (eighths, text) => {
    expect(formatEighths(eighths)).toBe(text);
  });

  it.each([-1, 1.5, Number.NaN])("rechaza %s", (value) => {
    expect(() => formatEighths(value)).toThrow(RangeError);
  });
});
