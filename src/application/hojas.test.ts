import { beforeEach, describe, expect, it } from "vitest";
import {
  addCrewMember,
  assignNeed,
  charactersOf,
  createCallLink,
  openCallSheet,
  removeCrewMember,
  revokeCallLink,
  sheetScenesOf,
  type CallLink,
  type CallLinkRepository,
  type CrewMember,
  type CrewRepository,
  type NewCrewMember,
  type TokenService,
} from "./hojas";
import type { StoredPlace } from "./localizaciones";
import type { StoredNeed } from "./necesidades";
import type { SavedDay } from "./plan";
import type { ProjectRepository, StoredProject, StoredScene } from "./proyectos";

const PROYECTO = "11111111-1111-4111-8111-111111111111";
const AJENO = "99999999-9999-4999-8999-999999999999";
const S1 = "22222222-2222-4222-8222-222222222222";
const S2 = "33333333-3333-4333-8333-333333333333";
const N1 = "55555555-5555-4555-8555-555555555555";
const TOKEN = "abcdefghijklmnopqrstuv";

const escena = (id: string, order: number, over: Partial<StoredScene> = {}): StoredScene => ({
  id,
  order,
  heading: "INT. CASA - DÍA",
  intExt: "INT",
  timeOfDay: "DIA",
  eighths: 8,
  setName: "CASA",
  elements: [
    { kind: "character", text: "ANA" },
    { kind: "dialogue", text: "Hola." },
  ],
  ...over,
});

const proyecto: StoredProject = {
  id: PROYECTO,
  title: "Marea de prueba",
  eighthsPerDay: 16,
  maxLocationsPerDay: 2,
  scenes: [
    escena(S1, 1, { number: "1A" }),
    escena(S2, 2, {
      setName: "PLAYA",
      placeName: "PLAYA",
      elements: [
        { kind: "character", text: "PEDRO" },
        { kind: "dialogue", text: "Ya." },
      ],
    }),
  ],
};

const proyectos: Pick<ProjectRepository, "get"> = {
  get: async (id) => (id === PROYECTO ? proyecto : null),
};

let siguiente = 1;
const nuevoId = () => `00000000-0000-4000-8000-${String(siguiente++).padStart(12, "0")}`;

class EquipoEnMemoria implements CrewRepository {
  filas: (CrewMember & { projectId: string })[] = [];
  async list(projectId: string) {
    return this.filas
      .filter((f) => f.projectId === projectId)
      .map((f) => ({ id: f.id, name: f.name, role: f.role, ...(f.character ? { character: f.character } : {}) }));
  }
  async add(projectId: string, m: NewCrewMember) {
    const id = nuevoId();
    this.filas.push({ ...m, id, projectId });
    return id;
  }
  async remove(projectId: string, id: string) {
    const antes = this.filas.length;
    this.filas = this.filas.filter((f) => !(f.projectId === projectId && f.id === id));
    return this.filas.length < antes;
  }
}

class EnlacesEnMemoria implements CallLinkRepository {
  filas: (CallLink & { projectId: string; tokenHash: string })[] = [];
  async list(projectId: string) {
    return this.filas.filter((f) => f.projectId === projectId);
  }
  async create(projectId: string, l: { crewMemberId: string; tokenHash: string; expiresAt: string }) {
    const id = nuevoId();
    this.filas.push({ ...l, id, projectId });
    return id;
  }
  async revoke(projectId: string, ids: readonly string[], at: string) {
    const tocadas = this.filas.filter((f) => f.projectId === projectId && ids.includes(f.id) && !f.revokedAt);
    for (const f of tocadas) f.revokedAt = at;
    return tocadas.length;
  }
  async find(hash: string) {
    return this.filas.find((f) => f.tokenHash === hash) ?? null;
  }
}

const tokens: TokenService = { generate: () => TOKEN, hash: (t) => `hash:${t}` };

let equipo: EquipoEnMemoria;
let enlaces: EnlacesEnMemoria;
let dias: SavedDay[];
const planes = { get: async (id: string) => (id === PROYECTO ? dias : []) };
const ahora = new Date("2027-03-01T09:00:00Z");

beforeEach(() => {
  equipo = new EquipoEnMemoria();
  enlaces = new EnlacesEnMemoria();
  dias = [
    { light: "DIA", sceneIds: [S1], date: "2027-03-02", callTime: "08:00" },
    { light: "DIA", sceneIds: [S2], date: "2027-03-03", callTime: "09:30" },
  ];
});

describe("addCrewMember", () => {
  it("apunta a una persona del equipo técnico", async () => {
    const r = await addCrewMember({ crew: equipo, projects: proyectos }, PROYECTO, { name: " Luis ", role: "Sonido" });
    expect(r.ok).toBe(true);
    expect(await equipo.list(PROYECTO)).toEqual([{ id: expect.any(String), name: "Luis", role: "Sonido" }]);
  });

  it("apunta a un intérprete con un personaje que sale en el guion", async () => {
    const r = await addCrewMember({ crew: equipo, projects: proyectos }, PROYECTO, {
      name: "Ana Ruiz",
      role: "Actriz",
      character: "ANA",
    });
    expect(r.ok).toBe(true);
    expect((await equipo.list(PROYECTO))[0].character).toBe("ANA");
  });

  it("rechaza datos vacíos, proyectos ajenos, personajes inventados o repetidos", async () => {
    const deps = { crew: equipo, projects: proyectos };
    expect(await addCrewMember(deps, PROYECTO, { name: "", role: "Sonido" })).toEqual({ ok: false, error: "Escribe el nombre." });
    expect(await addCrewMember(deps, AJENO, { name: "Luis", role: "Sonido" })).toMatchObject({ ok: false });
    expect(await addCrewMember(deps, "no-uuid", { name: "Luis", role: "Sonido" })).toMatchObject({ ok: false });
    expect(await addCrewMember(deps, PROYECTO, { name: "X", role: "Actor", character: "NADIE" })).toEqual({
      ok: false,
      error: "Ese personaje no sale en el guion.",
    });
    await addCrewMember(deps, PROYECTO, { name: "Ana", role: "Actriz", character: "ANA" });
    expect(await addCrewMember(deps, PROYECTO, { name: "Otra", role: "Actriz", character: "ANA" })).toEqual({
      ok: false,
      error: "Ese personaje ya tiene intérprete.",
    });
  });

  it("no deja pasar del máximo de personas", async () => {
    for (let i = 0; i < 200; i++) equipo.filas.push({ id: `m${i}`, name: "X", role: "Y", projectId: PROYECTO });
    expect(await addCrewMember({ crew: equipo, projects: proyectos }, PROYECTO, { name: "Luis", role: "Sonido" })).toMatchObject({
      ok: false,
    });
  });
});

describe("removeCrewMember", () => {
  it("quita a una persona y no acepta ids que no son uuid", async () => {
    const id = await equipo.add(PROYECTO, { name: "Luis", role: "Sonido" });
    expect(await removeCrewMember(equipo, PROYECTO, "x")).toBe(false);
    expect(await removeCrewMember(equipo, PROYECTO, id)).toBe(true);
    expect(await equipo.list(PROYECTO)).toEqual([]);
  });
});

describe("assignNeed", () => {
  const asignadas: [string, string | null][] = [];
  const needs = {
    setResponsible: async (_p: string, needId: string, memberId: string | null) => {
      asignadas.push([needId, memberId]);
      return true;
    },
  };

  it("asigna a alguien del equipo o deja la necesidad sin responsable", async () => {
    const id = await equipo.add(PROYECTO, { name: "Luis", role: "Sonido" });
    expect(await assignNeed({ needs, crew: equipo }, PROYECTO, N1, id)).toBe(true);
    expect(await assignNeed({ needs, crew: equipo }, PROYECTO, N1, "")).toBe(true);
    expect(asignadas).toEqual([
      [N1, id],
      [N1, null],
    ]);
  });

  it("no asigna a alguien de otro proyecto ni con ids raros", async () => {
    const id = await equipo.add(AJENO, { name: "Intrusa", role: "X" });
    expect(await assignNeed({ needs, crew: equipo }, PROYECTO, N1, id)).toBe(false);
    expect(await assignNeed({ needs, crew: equipo }, PROYECTO, "x", "")).toBe(false);
  });
});

describe("createCallLink y openCallSheet", () => {
  const leer = (over: Partial<Parameters<typeof openCallSheet>[0]> = {}) => ({
    lookup: enlaces,
    tokens,
    projects: proyectos,
    plans: planes,
    needs: { list: async (): Promise<StoredNeed[]> => necesidades },
    places: { list: async (): Promise<StoredPlace[]> => sitios },
    crew: equipo,
    ...over,
  });
  let necesidades: StoredNeed[] = [];
  let sitios: StoredPlace[] = [];

  beforeEach(() => {
    necesidades = [];
    sitios = [
      {
        id: "pl1",
        name: "Playa de Somo",
        address: "Somo, Cantabria",
        latitude: 43.45,
        longitude: -3.73,
        isPublicRoad: true,
        sets: [{ id: "set2", name: "PLAYA" }],
      },
    ];
  });

  it("crea un enlace que caduca una semana después de la última jornada y solo guarda el hash", async () => {
    const id = await equipo.add(PROYECTO, { name: "Ana", role: "Actriz", character: "ANA" });
    const r = await createCallLink({ crew: equipo, links: enlaces, plans: planes, tokens }, PROYECTO, id, ahora);
    expect(r).toEqual({ ok: true, token: TOKEN, expiresAt: "2027-03-10T23:59:59.000Z" });
    expect(enlaces.filas[0]).toMatchObject({ tokenHash: `hash:${TOKEN}`, crewMemberId: id });
    expect(JSON.stringify(enlaces.filas)).not.toContain(`"${TOKEN}"`);
  });

  it("un enlace nuevo revoca el anterior de la misma persona", async () => {
    const id = await equipo.add(PROYECTO, { name: "Ana", role: "Actriz", character: "ANA" });
    const deps = { crew: equipo, links: enlaces, plans: planes, tokens };
    await createCallLink(deps, PROYECTO, id, ahora);
    await createCallLink(deps, PROYECTO, id, ahora);
    expect(enlaces.filas.map((f) => Boolean(f.revokedAt))).toEqual([true, false]);
  });

  it("no crea enlaces sin fechas, para gente de otro proyecto o con el rodaje ya acabado", async () => {
    const id = await equipo.add(PROYECTO, { name: "Ana", role: "Actriz" });
    const deps = { crew: equipo, links: enlaces, plans: planes, tokens };
    expect(await createCallLink(deps, PROYECTO, "x", ahora)).toMatchObject({ ok: false });
    expect(await createCallLink(deps, AJENO, id, ahora)).toMatchObject({ ok: false });
    expect(await createCallLink(deps, PROYECTO, AJENO, ahora)).toMatchObject({ ok: false });
    expect(await createCallLink(deps, PROYECTO, id, new Date("2027-04-01T00:00:00Z"))).toMatchObject({ ok: false });
    dias = dias.map((d) => ({ light: d.light, sceneIds: d.sceneIds }));
    const r = await createCallLink(deps, PROYECTO, id, ahora);
    expect(r.ok).toBe(false);
    expect(enlaces.filas).toEqual([]);
  });

  it("abre la hoja de un intérprete con sus jornadas, su sitio y lo que le toca", async () => {
    const id = await equipo.add(PROYECTO, { name: "Pedro Gil", role: "Actor", character: "PEDRO" });
    necesidades = [
      { id: N1, sceneId: S2, category: "vestuario", description: "Neopreno", origin: "explicita", accepted: true, status: "pendiente" },
      { id: "n2", sceneId: S2, category: "attrezzo", description: "Toalla", origin: "explicita", accepted: true, status: "pendiente", responsibleId: id },
      { id: "n3", sceneId: S2, category: "vestuario", description: "Descartada", origin: "sugerida", accepted: false, status: "pendiente" },
    ];
    await createCallLink({ crew: equipo, links: enlaces, plans: planes, tokens }, PROYECTO, id, ahora);
    const r = await openCallSheet(leer(), TOKEN, ahora);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.sheet.projectTitle).toBe("Marea de prueba");
    expect(r.sheet.person.name).toBe("Pedro Gil");
    expect(r.sheet.days).toHaveLength(1);
    const [dia] = r.sheet.days;
    expect(dia).toMatchObject({ number: 2, date: "2027-03-03", callTime: "09:30" });
    expect(dia.locations).toEqual([{ name: "Playa de Somo", address: "Somo, Cantabria", latitude: 43.45, longitude: -3.73 }]);
    expect(dia.bring.map((n) => n.description)).toEqual(["Toalla"]);
    expect(dia.forScenes.map((n) => n.description)).toEqual(["Neopreno"]);
  });

  it("no enseña nada con un token mal formado, desconocido, caducado o revocado", async () => {
    const id = await equipo.add(PROYECTO, { name: "Ana", role: "Actriz" });
    expect(await openCallSheet(leer(), "corto", ahora)).toEqual({ ok: false, reason: "no-encontrado" });
    expect(await openCallSheet(leer(), TOKEN, ahora)).toEqual({ ok: false, reason: "no-encontrado" });
    await createCallLink({ crew: equipo, links: enlaces, plans: planes, tokens }, PROYECTO, id, ahora);
    expect(await openCallSheet(leer(), TOKEN, new Date("2027-03-11T00:00:00Z"))).toEqual({ ok: false, reason: "caducado" });
    await revokeCallLink(enlaces, PROYECTO, enlaces.filas[0].id, ahora);
    expect(await openCallSheet(leer(), TOKEN, ahora)).toEqual({ ok: false, reason: "revocado" });
  });

  it("si la persona o el proyecto ya no existen, no se encuentra", async () => {
    const id = await equipo.add(PROYECTO, { name: "Ana", role: "Actriz" });
    await createCallLink({ crew: equipo, links: enlaces, plans: planes, tokens }, PROYECTO, id, ahora);
    expect(await openCallSheet(leer({ crew: { list: async () => [] } }), TOKEN, ahora)).toEqual({
      ok: false,
      reason: "no-encontrado",
    });
    expect(await openCallSheet(leer({ projects: { get: async () => null } }), TOKEN, ahora)).toEqual({
      ok: false,
      reason: "no-encontrado",
    });
  });
});

describe("revokeCallLink", () => {
  it("revoca solo enlaces del proyecto y con ids válidos", async () => {
    const id = await enlaces.create(PROYECTO, { crewMemberId: "m", tokenHash: "h", expiresAt: "2027-03-10T00:00:00Z" });
    expect(await revokeCallLink(enlaces, PROYECTO, "x", ahora)).toBe(false);
    expect(await revokeCallLink(enlaces, AJENO, id, ahora)).toBe(false);
    expect(await revokeCallLink(enlaces, PROYECTO, id, ahora)).toBe(true);
    expect(await revokeCallLink(enlaces, PROYECTO, id, ahora)).toBe(false);
  });
});

describe("sheetScenesOf y charactersOf", () => {
  it("usa el sitio real si lo hay y si no el nombre del sitio o el decorado", () => {
    const escenas = sheetScenesOf(proyecto, [{ id: "p", name: "Casa", isPublicRoad: false, sets: [{ id: "s", name: "CASA" }] }]);
    expect(escenas[0]).toMatchObject({ number: "1A", location: { name: "Casa" }, characters: ["ANA"] });
    expect(escenas[1].location).toEqual({ name: "PLAYA" });
    expect(sheetScenesOf({ ...proyecto, scenes: [escena(S1, 1)] }, [])[0].location).toEqual({ name: "CASA" });
  });

  it("lista los personajes que hablan, sin repetir", () => {
    expect(charactersOf(proyecto)).toEqual(["ANA", "PEDRO"]);
  });
});
