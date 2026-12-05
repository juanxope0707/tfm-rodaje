import { describe, expect, it } from "vitest";
import { estimateLocations, proposeSchedule, type PlanScene } from "./schedule";

function scene(
  id: string,
  order: number,
  setName: string,
  timeOfDay: PlanScene["timeOfDay"],
  eighths: number,
  placeId?: string,
): PlanScene {
  return { id, order, setName, timeOfDay, eighths, ...(placeId ? { placeId } : {}) };
}

describe("proposeSchedule", () => {
  it("no propone jornadas si no hay escenas", () => {
    expect(proposeSchedule([], { eighthsPerDay: 32 })).toEqual([]);
  });

  it("junta en una jornada las escenas de una localización que caben", () => {
    const days = proposeSchedule(
      [scene("1", 1, "COCINA", "DIA", 8), scene("2", 2, "COCINA", "DIA", 8)],
      { eighthsPerDay: 32 },
    );
    expect(days).toEqual([
      { number: 1, light: "DIA", sceneIds: ["1", "2"], locations: ["COCINA"], eighths: 16 },
    ]);
  });

  it("rueda primero todo lo de día y después todo lo de noche", () => {
    const days = proposeSchedule(
      [
        scene("1", 1, "CASA", "NOCHE", 8),
        scene("2", 2, "CALLE", "DIA", 8),
        scene("3", 3, "CASA", "DIA", 8),
      ],
      { eighthsPerDay: 40 },
    );
    expect(days.map((d) => [d.light, d.sceneIds])).toEqual([
      ["DIA", ["3", "2"]],
      ["NOCHE", ["1"]],
    ]);
  });

  it("agrupa por localización aunque el guion vaya y vuelva", () => {
    const days = proposeSchedule(
      [
        scene("1", 1, "CASA", "DIA", 8),
        scene("2", 2, "PARQUE", "DIA", 8),
        scene("3", 3, "CASA", "DIA", 8),
      ],
      { eighthsPerDay: 40, maxLocationsPerDay: 1 },
    );
    expect(days.map((d) => d.sceneIds)).toEqual([["1", "3"], ["2"]]);
  });

  it("abre otra jornada cuando se llena el ritmo", () => {
    const days = proposeSchedule(
      [
        scene("1", 1, "CASA", "DIA", 20),
        scene("2", 2, "CASA", "DIA", 20),
        scene("3", 3, "CASA", "DIA", 12),
      ],
      { eighthsPerDay: 32 },
    );
    expect(days.map((d) => [d.sceneIds, d.eighths])).toEqual([
      [["1"], 20],
      [["2", "3"], 32],
    ]);
  });

  it("una escena más larga que el ritmo ocupa su propia jornada", () => {
    const days = proposeSchedule(
      [scene("1", 1, "CASA", "DIA", 40), scene("2", 2, "CASA", "DIA", 1)],
      { eighthsPerDay: 32 },
    );
    expect(days.map((d) => d.sceneIds)).toEqual([["1"], ["2"]]);
  });

  it("aprovecha el hueco con la siguiente localización hasta el máximo", () => {
    const scenes = [
      scene("1", 1, "CASA", "DIA", 8),
      scene("2", 2, "PARQUE", "DIA", 8),
      scene("3", 3, "BAR", "DIA", 8),
    ];
    expect(proposeSchedule(scenes, { eighthsPerDay: 40 }).map((d) => d.locations)).toEqual([
      ["CASA", "PARQUE"],
      ["BAR"],
    ]);
    expect(
      proposeSchedule(scenes, { eighthsPerDay: 40, maxLocationsPerDay: 3 }).map((d) => d.locations),
    ).toEqual([["CASA", "PARQUE", "BAR"]]);
  });

  it("agrupa por sitio real cuando varias localizaciones del guion son la misma casa", () => {
    const days = proposeSchedule(
      [
        scene("1", 1, "CASA DE ANA - COCINA", "DIA", 8, "casa-ana"),
        scene("2", 2, "PARQUE", "DIA", 8),
        scene("3", 3, "CASA DE ANA - SALÓN", "DIA", 8, "casa-ana"),
      ],
      { eighthsPerDay: 40, maxLocationsPerDay: 1 },
    );
    expect(days.map((d) => [d.locations, d.sceneIds])).toEqual([
      [["casa-ana"], ["1", "3"]],
      [["PARQUE"], ["2"]],
    ]);
  });

  it("rueda con las de día las escenas sin luz definida", () => {
    const days = proposeSchedule([scene("1", 1, "SÓTANO", "SIN_DEFINIR", 8)], { eighthsPerDay: 32 });
    expect(days[0].light).toBe("DIA");
  });

  it("da siempre el mismo plan con los mismos datos", () => {
    const scenes = [
      scene("3", 3, "BAR", "NOCHE", 6),
      scene("1", 1, "CASA", "DIA", 9),
      scene("2", 2, "BAR", "DIA", 30),
    ];
    const first = proposeSchedule(scenes, { eighthsPerDay: 32 });
    const second = proposeSchedule([...scenes].reverse(), { eighthsPerDay: 32 });
    expect(second).toEqual(first);
  });

  it.each([0, -8, 2.5])("rechaza un ritmo de %s", (eighthsPerDay) => {
    expect(() => proposeSchedule([], { eighthsPerDay })).toThrow(RangeError);
  });

  it("rechaza un máximo de localizaciones de 0", () => {
    expect(() => proposeSchedule([], { eighthsPerDay: 32, maxLocationsPerDay: 0 })).toThrow(RangeError);
  });

  it.each([0, -1, 1.5])("rechaza una escena de %s octavos", (eighths) => {
    expect(() => proposeSchedule([scene("1", 1, "CASA", "DIA", eighths)], { eighthsPerDay: 32 })).toThrow(
      /escena 1/,
    );
  });
});

describe("estimateLocations", () => {
  it("suma octavos de día y de noche y estima los días de cada localización", () => {
    const estimates = estimateLocations(
      [
        scene("1", 1, "CASA", "DIA", 20),
        scene("2", 2, "CALLE", "NOCHE", 4),
        scene("3", 3, "CASA", "NOCHE", 10),
        scene("4", 4, "CASA", "DIA", 20),
      ],
      32,
    );
    expect(estimates).toEqual([
      { location: "CASA", sceneIds: ["1", "3", "4"], dayEighths: 40, nightEighths: 10, estimatedDays: 3 },
      { location: "CALLE", sceneIds: ["2"], dayEighths: 0, nightEighths: 4, estimatedDays: 1 },
    ]);
  });

  it("devuelve una lista vacía si no hay escenas", () => {
    expect(estimateLocations([], 32)).toEqual([]);
  });

  it("rechaza un ritmo no válido", () => {
    expect(() => estimateLocations([], 0)).toThrow(RangeError);
  });
});
