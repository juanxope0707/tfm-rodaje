import { describe, expect, it } from "vitest";
import { GUION_TRANVIA } from "@/content/ejemplos/el-ultimo-tranvia/guion";
import { prepareTestAccount, type AccountAdmin, type TestSeed, type UserSession } from "./cuenta-prueba";
import type { CrewMember, CrewRepository, NewCrewMember } from "./hojas";
import type { NewProjectData, ProjectRepository, ProjectSummary, StoredProject } from "./proyectos";

/** Base de datos en memoria con el mismo comportamiento que importa aquí: proyectos y equipo por usuario. */
class Mundo {
  usuarios = new Map<string, string>();
  proyectos: (ProjectSummary & { data: NewProjectData })[] = [];
  equipo = new Map<string, CrewMember[]>();

  admin: AccountAdmin = {
    ensureUser: async (email, password) => {
      if (this.usuarios.has(email)) return "existing";
      this.usuarios.set(email, password);
      return "created";
    },
  };

  sesion = async (email: string, password: string): Promise<UserSession | null> => {
    if (this.usuarios.get(email) !== password) return null;
    const projects: ProjectRepository = {
      create: async (data) => {
        const id = `00000000-0000-4000-8000-00000000000${this.proyectos.length + 1}`;
        this.proyectos.push({ id, title: data.title, sceneCount: data.scenes.length, updatedAt: "", data });
        return id;
      },
      list: async () => this.proyectos,
      get: async (id): Promise<StoredProject | null> => {
        const p = this.proyectos.find((x) => x.id === id);
        if (!p) return null;
        return {
          id: p.id,
          title: p.title,
          eighthsPerDay: 32,
          maxLocationsPerDay: 2,
          scenes: p.data.scenes.map((s) => ({ ...s, id: `esc-${s.order}`, setName: s.set })),
        };
      },
    };
    const crew: CrewRepository = {
      list: async (projectId) => this.equipo.get(projectId) ?? [],
      add: async (projectId, m: NewCrewMember) => {
        const lista = this.equipo.get(projectId) ?? [];
        lista.push({ id: `m-${lista.length + 1}`, ...m });
        this.equipo.set(projectId, lista);
        return `m-${lista.length}`;
      },
      remove: async () => false,
    };
    return { projects, crew };
  };
}

const SEMILLA: TestSeed = {
  title: "El último tranvía (prueba)",
  fileName: "el-ultimo-tranvia.fountain",
  source: GUION_TRANVIA,
  crew: [
    { name: "Ana Prieto", role: "Dirección" },
    { name: "Bruno Sanz", role: "Intérprete", character: "RAMÓN" },
    { name: "Carla Vidal", role: "Intérprete", character: "ALGUIEN QUE NO SALE" },
  ],
};

const CUENTA = { email: "prueba@tfm-rodaje.test", password: "contraseña-de-prueba" };

describe("prepareTestAccount (RF-18: usuario de prueba con datos inventados)", () => {
  it("crea el usuario, un proyecto con el guion y el equipo que encaja con el guion", async () => {
    const mundo = new Mundo();
    const r = await prepareTestAccount({ admin: mundo.admin, openSession: mundo.sesion }, CUENTA, SEMILLA);

    expect(r).toEqual({ ok: true, user: "created", project: "created", crewAdded: 2, crewSkipped: ["Carla Vidal"] });
    expect(mundo.proyectos).toHaveLength(1);
    expect(mundo.proyectos[0].title).toBe("El último tranvía (prueba)");
    expect(mundo.proyectos[0].sceneCount).toBeGreaterThan(0);
    expect(mundo.equipo.get(mundo.proyectos[0].id)?.map((m) => m.name)).toEqual(["Ana Prieto", "Bruno Sanz"]);
  });

  it("se puede repetir: no duplica el proyecto ni el equipo", async () => {
    const mundo = new Mundo();
    const deps = { admin: mundo.admin, openSession: mundo.sesion };
    await prepareTestAccount(deps, CUENTA, SEMILLA);
    const r = await prepareTestAccount(deps, CUENTA, SEMILLA);

    expect(r).toEqual({ ok: true, user: "existing", project: "existing", crewAdded: 0, crewSkipped: [] });
    expect(mundo.proyectos).toHaveLength(1);
    expect(mundo.equipo.get(mundo.proyectos[0].id)).toHaveLength(2);
  });

  it("solo admite correos de dominios reservados, para no crear nunca la cuenta de una persona real", async () => {
    const mundo = new Mundo();
    const deps = { admin: mundo.admin, openSession: mundo.sesion };
    for (const email of ["alguien@gmail.com", "no-es-un-correo", "x@tfm-rodaje.testing"]) {
      const r = await prepareTestAccount(deps, { ...CUENTA, email }, SEMILLA);
      expect(r.ok).toBe(false);
    }
    for (const email of ["a@b.test", "a@b.example", "a@example.com", "a@x.invalid"]) {
      const r = await prepareTestAccount(deps, { ...CUENTA, email }, SEMILLA);
      expect(r.ok).toBe(true);
    }
    expect(mundo.usuarios.has("alguien@gmail.com")).toBe(false);
  });

  it("pide una contraseña de al menos 8 caracteres (ADR-010) y no crea nada si es corta", async () => {
    const mundo = new Mundo();
    const r = await prepareTestAccount({ admin: mundo.admin, openSession: mundo.sesion }, { ...CUENTA, password: "corta" }, SEMILLA);
    expect(r).toEqual({ ok: false, error: expect.stringContaining("8 caracteres") });
    expect(mundo.usuarios.size).toBe(0);
  });

  it("si el usuario ya existía con otra contraseña, lo explica y no toca nada", async () => {
    const mundo = new Mundo();
    mundo.usuarios.set(CUENTA.email, "otra-contraseña");
    const r = await prepareTestAccount({ admin: mundo.admin, openSession: mundo.sesion }, CUENTA, SEMILLA);
    expect(r).toEqual({ ok: false, error: expect.stringContaining("ya existe") });
    expect(mundo.proyectos).toHaveLength(0);
  });

  it("si el guion de la semilla no tiene escenas, devuelve el error del caso de uso", async () => {
    const mundo = new Mundo();
    const r = await prepareTestAccount(
      { admin: mundo.admin, openSession: mundo.sesion },
      CUENTA,
      { ...SEMILLA, source: "Sin escenas." },
    );
    expect(r).toEqual({ ok: false, error: expect.stringContaining("ninguna escena") });
  });
});
