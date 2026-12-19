import { describe, expect, it } from "vitest";
import { destinoSeguro } from "./destino";

describe("destinoSeguro (?siguiente= tras entrar)", () => {
  it("vuelve a una ruta propia con su consulta", () => {
    expect(destinoSeguro("/proyectos/abc/plan")).toBe("/proyectos/abc/plan");
    expect(destinoSeguro("/proyectos?vista=lista#arriba")).toBe("/proyectos?vista=lista#arriba");
  });

  it("sin destino, al inicio", () => {
    expect(destinoSeguro(undefined)).toBe("/");
    expect(destinoSeguro("")).toBe("/");
  });

  it("nunca lleva a otra web (redirección abierta, OWASP A01)", () => {
    for (const malo of [
      "https://otra.example/",
      "//otra.example/",
      "/\\otra.example/",
      "\\\\otra.example",
      "/\t/otra.example",
      "javascript:alert(1)",
      "proyectos",
    ]) {
      expect(destinoSeguro(malo)).toBe("/");
    }
  });
});
