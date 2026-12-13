import { describe, expect, it } from "vitest";
import { resumenIA } from "./resumen-ia";

describe("resumenIA", () => {
  it("cuenta lo añadido, lo repetido y lo descartado", () => {
    expect(resumenIA({ added: 3, duplicates: 2, rejected: 1 })).toBe(
      "Se han añadido 3 necesidades con la frase del guion de la que salen, 2 ya estaban, se ha descartado 1 propuesta que no citaba una frase real del guion.",
    );
    expect(resumenIA({ added: 1, duplicates: 1, rejected: 2 })).toBe(
      "Se ha añadido 1 necesidad con la frase del guion de la que sale, 1 ya estaba, se han descartado 2 propuestas que no citaban una frase real del guion.",
    );
  });

  it("dice cuando no hay nada nuevo", () => {
    expect(resumenIA({ added: 0, duplicates: 0, rejected: 0 })).toBe("La IA no ha encontrado necesidades nuevas.");
  });
});
