import { beforeEach, describe, expect, it } from "vitest";
import type { PlanDay } from "@/domain/plan";
import { planOf, savePlan, scheduleOf, warningScenesOf, type PlanRepository, type SavedDay } from "./plan";
import type { ProjectRepository, StoredProject, StoredScene } from "./proyectos";

const PROYECTO = "11111111-1111-4111-8111-111111111111";
const S1 = "22222222-2222-4222-8222-222222222222";
const S2 = "33333333-3333-4333-8333-333333333333";
const S3 = "44444444-4444-4444-8444-444444444444";

const escena = (id: string, order: number, over: Partial<StoredScene> = {}): StoredScene => ({
  id,
  order,
  heading: "INT. CASA - DÍA",
  intExt: "INT",
  timeOfDay: "DIA",
  eighths: 8,
  setName: "CASA",
  elements: [
    { kind: "action", text: "Ana entra." },
    { kind: "character", text: "ANA" },
    { kind: "dialogue", text: "Hola." },
  ],
  ...over,
});

const proyecto: StoredProject = {
  id: PROYECTO,
  title: "Prueba",
  eighthsPerDay: 16,
  maxLocationsPerDay: 2,
  minRestHours: 12,
  scenes: [
    escena(S1, 1),
    escena(S2, 2, { timeOfDay: "NOCHE", setName: "PLAYA", intExt: "EXT", elements: [{ kind: "action", text: "Noa (9) corre." }] }),
    escena(S3, 3),
  ],
};

class PlanEnMemoria implements PlanRepository {
  dias: SavedDay[] = [];
  async get(projectId: string) {
    return projectId === PROYECTO ? structuredClone(this.dias) : [];
  }
  async replace(_projectId: string, days: SavedDay[]) {
    this.dias = structuredClone(days);
  }
}

const proyectos: Pick<ProjectRepository, "get"> = {
  get: async (id) => (id === PROYECTO ? structuredClone(proyecto) : null),
};

describe("planOf", () => {
  it("sin plan guardado da la propuesta calculada, sin fechas", () => {
    const r = planOf(proyecto, []);
    expect(r.saved).toBe(false);
    expect(r.days).toEqual([{ sceneIds: [S1, S3] }, { sceneIds: [S2] }]);
    expect(r.proposal).toEqual(r.days);
  });

  it("con plan guardado lo usa, repasado contra las escenas del guion", () => {
    const r = planOf(proyecto, [{ light: "DIA", sceneIds: [S3, S1, S2], date: "2027-01-10", callTime: "08:00" }]);
    expect(r.saved).toBe(true);
    expect(r.days).toEqual([{ sceneIds: [S3, S1, S2], date: "2027-01-10", callTime: "08:00" }]);
  });
});

describe("scheduleOf", () => {
  it("convierte el plan en jornadas con su luz, sitios y octavos para las demás pantallas", () => {
    const days: PlanDay[] = [{ sceneIds: [S2, S1] }, { sceneIds: [] }];
    expect(scheduleOf(proyecto, days)).toEqual([
      { number: 1, light: "DIA", sceneIds: [S2, S1], locations: ["PLAYA", "CASA"], eighths: 16 },
      { number: 2, light: "DIA", sceneIds: [], locations: [], eighths: 0 },
    ]);
    expect(scheduleOf(proyecto, [{ sceneIds: [S2] }])[0].light).toBe("NOCHE");
  });
});

describe("warningScenesOf", () => {
  it("saca quién sale, el sitio y si hay menores con las reglas de RF-04", () => {
    const conSitio = { ...proyecto, scenes: [escena(S1, 1, { placeName: "PISO DE LUIS" }), proyecto.scenes[1]] };
    expect(warningScenesOf(conSitio)).toEqual([
      { id: S1, order: 1, eighths: 8, timeOfDay: "DIA", location: "PISO DE LUIS", characters: ["ANA"], minor: false },
      { id: S2, order: 2, eighths: 8, timeOfDay: "NOCHE", location: "PLAYA", characters: [], minor: true },
    ]);
  });
});

describe("savePlan", () => {
  let plan: PlanEnMemoria;
  beforeEach(() => {
    plan = new PlanEnMemoria();
  });
  const guardar = (input: unknown, id = PROYECTO) => savePlan({ plans: plan, projects: proyectos }, id, input);

  it("guarda las jornadas en orden, con su luz, fechas y horas", async () => {
    const r = await guardar({
      days: [
        { sceneIds: [S2], date: "2027-01-10", callTime: "18:00", wrapTime: "04:00" },
        { sceneIds: [S1, S3], date: "", callTime: "", wrapTime: "" },
      ],
    });
    expect(r).toEqual({ ok: true });
    expect(plan.dias).toEqual([
      { light: "NOCHE", sceneIds: [S2], date: "2027-01-10", callTime: "18:00", wrapTime: "04:00" },
      { light: "DIA", sceneIds: [S1, S3] },
    ]);
  });

  it("admite jornadas vacías", async () => {
    expect(await guardar({ days: [{ sceneIds: [S1, S2, S3] }, { sceneIds: [] }] })).toEqual({ ok: true });
    expect(plan.dias[1]).toEqual({ light: "DIA", sceneIds: [] });
  });

  it("rechaza un plan al que le falta una escena o la repite", async () => {
    const error = { ok: false, error: "El plan tiene que llevar cada escena del guion una sola vez." };
    expect(await guardar({ days: [{ sceneIds: [S1, S2] }] })).toEqual(error);
    expect(await guardar({ days: [{ sceneIds: [S1, S2, S3, S1] }] })).toEqual(error);
    expect(await guardar({ days: [{ sceneIds: [S1, S2, "otra"] }] })).toEqual(error);
    expect(plan.dias).toEqual([]);
  });

  it("rechaza fechas y horas que no existen", async () => {
    expect(await guardar({ days: [{ sceneIds: [S1, S2, S3], date: "2027-02-30" }] })).toEqual({
      ok: false,
      error: "Fecha no válida.",
    });
    expect(await guardar({ days: [{ sceneIds: [S1, S2, S3], callTime: "25:00" }] })).toEqual({
      ok: false,
      error: "Hora no válida.",
    });
  });

  it("rechaza un plan sin jornadas o con campos de otro tipo", async () => {
    expect((await guardar({ days: [] })).ok).toBe(false);
    expect((await guardar({ days: "todas" })).ok).toBe(false);
    expect((await guardar(null)).ok).toBe(false);
  });

  it("no toca proyectos que no existen o no son del usuario", async () => {
    const r = await guardar({ days: [{ sceneIds: [] }] }, "22222222-0000-4000-8000-000000000000");
    expect(r).toEqual({ ok: false, error: "No se encuentra el proyecto." });
    expect(await guardar({ days: [{ sceneIds: [] }] }, "no-es-un-id")).toEqual({
      ok: false,
      error: "No se encuentra el proyecto.",
    });
  });
});
