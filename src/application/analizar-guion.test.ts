import { describe, expect, it } from "vitest";
import { GUION_TRANVIA } from "@/content/ejemplos/el-ultimo-tranvia/guion";
import { analyzeScript } from "./analizar-guion";

describe("analyzeScript con el guion de la demo", () => {
  const analysis = analyzeScript(GUION_TRANVIA, { eighthsPerDay: 24 });

  it("lee título, autor y todas las escenas", () => {
    expect(analysis.title).toBe("El último tranvía");
    expect(analysis.author).toBe("Juan Paraíso");
    expect(analysis.scenes).toHaveLength(10);
    expect(analysis.scenes[0]).toMatchObject({
      id: "esc-1",
      setName: "CASA DE ELENA - COCINA",
      place: "CASA DE ELENA",
      timeOfDay: "NOCHE",
      characters: ["ELENA", "RAMÓN"],
    });
  });

  it("agrupa las localizaciones del guion por sitio real", () => {
    const casa = analysis.places.find((p) => p.location === "CASA DE ELENA");
    expect(casa?.sets).toEqual(["CASA DE ELENA - COCINA", "CASA DE ELENA - DORMITORIO"]);
    expect(analysis.places.map((p) => p.location)).toEqual([
      "CASA DE ELENA",
      "COCHERAS DEL TRANVÍA",
      "TRANVÍA",
      "PARADA DE LA PLAZA",
      "BAR EL FARO",
    ]);
  });

  it("cuenta personajes por escenas y ordena por presencia", () => {
    expect(analysis.characters[0].name).toBe("ELENA");
    expect(analysis.characters.map((c) => c.name)).toEqual(["ELENA", "RAMÓN", "LUCÍA"]);
  });

  it("el plan incluye cada escena una sola vez y suma los octavos del guion", () => {
    const ids = analysis.schedule.flatMap((d) => d.sceneIds);
    expect(new Set(ids).size).toBe(analysis.scenes.length);
    expect(analysis.schedule.reduce((s, d) => s + d.eighths, 0)).toBe(analysis.totalEighths);
    expect(analysis.options).toEqual({ eighthsPerDay: 24, maxLocationsPerDay: 2 });
  });

  it("recorta la sinopsis larga por palabra entera", () => {
    for (const scene of analysis.scenes) expect(scene.synopsis.length).toBeLessThanOrEqual(140);
    const larga = analysis.scenes[0].synopsis;
    expect(larga.endsWith("…")).toBe(true);
    expect(analysis.scenes[0].synopsis).toMatch(/\p{L}…$/u);
  });

  it("una sinopsis corta queda entera", () => {
    expect(analysis.scenes[8].synopsis).toBe(
      "Elena duerme vestida encima de la cama. Su móvil vibra sin parar en la mesilla. Abre un ojo.",
    );
  });
});

describe("analyzeScript con un guion mínimo", () => {
  it("sin portada usa 'Sin título' y no inventa autor", () => {
    const analysis = analyzeScript("INT. BAR - DÍA\n\nAlguien entra.\n", { eighthsPerDay: 32, maxLocationsPerDay: 1 });
    expect(analysis.title).toBe("Sin título");
    expect(analysis.author).toBeUndefined();
    expect(analysis.options.maxLocationsPerDay).toBe(1);
  });
});
