import { describe, expect, it } from "vitest";
import { planWarnings, reconcilePlan, restHours, warningText, type PlanDay, type WarningScene } from "./plan";

const scene = (id: string, over: Partial<WarningScene> = {}): WarningScene => ({
  id,
  order: Number(id.replace(/\D/g, "")) || 1,
  eighths: 8,
  timeOfDay: "DIA",
  location: "CASA",
  characters: [],
  ...over,
});

const options = { eighthsPerDay: 32, minRestHours: 12 };

describe("reconcilePlan", () => {
  it("deja igual un plan guardado que tiene todas las escenas", () => {
    const saved: PlanDay[] = [{ sceneIds: ["s2", "s1"], date: "2027-01-10" }, { sceneIds: ["s3"] }];
    expect(reconcilePlan(saved, ["s1", "s2", "s3"])).toEqual(saved);
  });

  it("quita escenas que ya no existen y las repetidas", () => {
    const saved: PlanDay[] = [{ sceneIds: ["s1", "fantasma", "s1"] }, { sceneIds: ["s2", "s1"] }];
    expect(reconcilePlan(saved, ["s1", "s2"])).toEqual([{ sceneIds: ["s1"] }, { sceneIds: ["s2"] }]);
  });

  it("pone las escenas que faltan en una jornada nueva al final, en el orden del guion", () => {
    const saved: PlanDay[] = [{ sceneIds: ["s1"], date: "2027-01-10", callTime: "08:00" }];
    expect(reconcilePlan(saved, ["s1", "s2", "s3"])).toEqual([
      { sceneIds: ["s1"], date: "2027-01-10", callTime: "08:00" },
      { sceneIds: ["s2", "s3"] },
    ]);
  });
});

describe("restHours", () => {
  it("cuenta las horas entre el fin de una jornada y la citación de la siguiente", () => {
    expect(
      restHours({ sceneIds: [], date: "2027-01-10", callTime: "08:00", wrapTime: "20:00" }, {
        sceneIds: [],
        date: "2027-01-11",
        callTime: "07:00",
      }),
    ).toBe(11);
  });

  it("una jornada que acaba de madrugada termina al día siguiente", () => {
    expect(
      restHours({ sceneIds: [], date: "2027-01-10", callTime: "18:00", wrapTime: "04:30" }, {
        sceneIds: [],
        date: "2027-01-11",
        callTime: "16:30",
      }),
    ).toBe(12);
  });

  it("sin fecha, sin fin o sin citación no se puede calcular", () => {
    const full: PlanDay = { sceneIds: [], date: "2027-01-10", callTime: "08:00", wrapTime: "20:00" };
    expect(restHours({ ...full, wrapTime: undefined }, full)).toBeNull();
    expect(restHours(full, { ...full, callTime: undefined })).toBeNull();
    expect(restHours(full, { ...full, date: undefined })).toBeNull();
  });
});

describe("planWarnings", () => {
  it("un plan con fechas, descanso y ritmo correctos no avisa de nada", () => {
    const scenes = [scene("s1", { characters: ["ANA"] }), scene("s2", { characters: ["ANA"] })];
    const days: PlanDay[] = [
      { sceneIds: ["s1", "s2"], date: "2027-01-10", callTime: "08:00", wrapTime: "18:00" },
    ];
    expect(planWarnings(days, scenes, options)).toEqual([]);
  });

  it("avisa de cada jornada con escenas y sin fecha, pero no de una vacía", () => {
    const days: PlanDay[] = [{ sceneIds: ["s1"] }, { sceneIds: [] }, { sceneIds: ["s2"], date: "2027-01-11" }];
    expect(planWarnings(days, [scene("s1"), scene("s2")], options)).toEqual([{ kind: "sin-fecha", day: 1 }]);
  });

  it("avisa del descanso corto en la jornada siguiente, ordenando por fecha", () => {
    const days: PlanDay[] = [
      { sceneIds: ["s2"], date: "2027-01-11", callTime: "07:00", wrapTime: "17:00" },
      { sceneIds: ["s1"], date: "2027-01-10", callTime: "12:00", wrapTime: "23:00" },
    ];
    expect(planWarnings(days, [scene("s1"), scene("s2")], options)).toEqual([
      { kind: "descanso-corto", day: 1, hours: 8, minimum: 12 },
    ]);
  });

  it("dos jornadas el mismo día y a la vez cuentan como descanso negativo", () => {
    const days: PlanDay[] = [
      { sceneIds: ["s1"], date: "2027-01-10", callTime: "08:00", wrapTime: "14:00" },
      { sceneIds: ["s2"], date: "2027-01-10", callTime: "13:00", wrapTime: "18:00" },
    ];
    expect(planWarnings(days, [scene("s1"), scene("s2")], options)).toEqual([
      { kind: "descanso-corto", day: 2, hours: -1, minimum: 12 },
    ]);
  });

  it("avisa de la jornada que pasa del ritmo", () => {
    const days: PlanDay[] = [{ sceneIds: ["s1", "s2"], date: "2027-01-10" }];
    const scenes = [scene("s1", { eighths: 20 }), scene("s2", { eighths: 20 })];
    expect(planWarnings(days, scenes, options)).toEqual([{ kind: "ritmo", day: 1, eighths: 40, limit: 32 }]);
  });

  it("avisa del intérprete que viene un día por una sola escena si tiene más en otras jornadas", () => {
    const scenes = [
      scene("s1", { characters: ["ANA", "LUIS"] }),
      scene("s2", { characters: ["ANA"] }),
      scene("s3", { characters: ["LUIS", "MARTA"] }),
    ];
    const days: PlanDay[] = [
      { sceneIds: ["s1", "s2"], date: "2027-01-10" },
      { sceneIds: ["s3"], date: "2027-01-11" },
    ];
    // MARTA solo tiene una escena en todo el guion: no hay nada que agrupar
    expect(planWarnings(days, scenes, options)).toEqual([
      { kind: "una-escena", day: 1, character: "LUIS", sceneId: "s1" },
      { kind: "una-escena", day: 2, character: "LUIS", sceneId: "s3" },
    ]);
  });

  it("avisa de los menores en escenas de noche", () => {
    const scenes = [scene("s1", { timeOfDay: "NOCHE", minor: true }), scene("s2", { minor: true })];
    const days: PlanDay[] = [{ sceneIds: ["s1", "s2"], date: "2027-01-10" }];
    expect(planWarnings(days, scenes, options)).toEqual([{ kind: "menores-noche", day: 1, sceneId: "s1" }]);
  });

  it("avisa una vez por jornada de cada localización sin dirección", () => {
    const scenes = [scene("s1", { location: "FARO" }), scene("s2", { location: "FARO" }), scene("s3")];
    const days: PlanDay[] = [{ sceneIds: ["s1", "s2", "s3"], date: "2027-01-10" }];
    expect(planWarnings(days, scenes, { ...options, locationsWithoutAddress: ["FARO"] })).toEqual([
      { kind: "sin-direccion", day: 1, location: "FARO" },
    ]);
  });

  it("ignora escenas que no conoce", () => {
    expect(planWarnings([{ sceneIds: ["nada"], date: "2027-01-10" }], [], options)).toEqual([]);
  });
});

describe("warningText", () => {
  it("explica cada aviso en castellano", () => {
    expect(warningText({ kind: "sin-fecha", day: 2 })).toBe("Jornada sin fecha");
    expect(warningText({ kind: "sin-direccion", day: 1, location: "FARO" })).toBe(
      "FARO no tiene dirección: ponla en Localizaciones",
    );
    expect(warningText({ kind: "descanso-corto", day: 2, hours: 8, minimum: 12 })).toBe(
      "Solo 8 h de descanso desde la jornada anterior (mínimo 12 h)",
    );
    expect(warningText({ kind: "descanso-corto", day: 2, hours: -1.5, minimum: 12 })).toBe(
      "Se solapa con la jornada anterior",
    );
    expect(warningText({ kind: "ritmo", day: 1, eighths: 40, limit: 32 })).toBe(
      "5 pág. y pasa del ritmo previsto (4 pág. por jornada)",
    );
    expect(warningText({ kind: "una-escena", day: 1, character: "LUIS", sceneId: "s1" })).toBe(
      "LUIS viene solo para una escena: puede ir en otra jornada suya",
    );
    expect(warningText({ kind: "menores-noche", day: 1, sceneId: "s1" })).toBe(
      "Menores en una escena de noche: revisa el horario permitido",
    );
  });
});
