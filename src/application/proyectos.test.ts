import { describe, expect, it } from "vitest";
import { GUION_TRANVIA } from "@/content/ejemplos/el-ultimo-tranvia/guion";
import { OPCIONES as OPCIONES_DEMO } from "@/content/ejemplos/marea-baja/analisis";
import { analyzeScript } from "./analizar-guion";
import {
  analysisOf,
  createProjectFromScript,
  MAX_SOURCE_CHARS,
  type NewProjectData,
  type ProjectRepository,
  type StoredProject,
} from "./proyectos";

/** Repositorio en memoria: guarda lo que recibe y lo devuelve como lo haría la base de datos. */
class RepositorioFalso implements ProjectRepository {
  guardado: NewProjectData | null = null;
  async create(data: NewProjectData) {
    this.guardado = data;
    return "p-1";
  }
  async list() {
    return [];
  }
  async get(): Promise<StoredProject | null> {
    const d = this.guardado;
    if (!d) return null;
    const placeOf = new Map(d.sets.map((s) => [s.name, s.place]));
    return {
      id: "p-1",
      title: d.title,
      author: d.titlePage["autor"],
      eighthsPerDay: OPCIONES_DEMO.eighthsPerDay,
      maxLocationsPerDay: OPCIONES_DEMO.maxLocationsPerDay,
      scenes: d.scenes.map((s) => ({
        id: `esc-${s.order}`,
        order: s.order,
        number: s.number,
        heading: s.heading,
        intExt: s.intExt,
        timeOfDay: s.timeOfDay,
        eighths: s.eighths,
        setName: s.set,
        placeName: placeOf.get(s.set),
        elements: s.elements,
      })),
    };
  }
}

describe("createProjectFromScript", () => {
  it("guarda el desglose del guion: sitios, localizaciones, personajes y escenas", async () => {
    const repo = new RepositorioFalso();
    const result = await createProjectFromScript(repo, { fileName: "tranvia.fountain", source: GUION_TRANVIA });

    expect(result).toEqual({ ok: true, id: "p-1" });
    const d = repo.guardado!;
    expect(d.title).toBe("El último tranvía");
    expect(d.places).toEqual(["CASA DE ELENA", "COCHERAS DEL TRANVÍA", "TRANVÍA", "PARADA DE LA PLAZA", "BAR EL FARO"]);
    expect(d.sets).toContainEqual({ name: "CASA DE ELENA - DORMITORIO", place: "CASA DE ELENA" });
    expect(d.characters).toEqual(["ELENA", "RAMÓN", "LUCÍA"]);
    expect(d.scenes).toHaveLength(10);
    expect(d.scenes[0]).toMatchObject({ order: 1, set: "CASA DE ELENA - COCINA", timeOfDay: "NOCHE" });
  });

  it("un proyecto guardado se analiza igual que la demo", async () => {
    const repo = new RepositorioFalso();
    await createProjectFromScript(repo, { fileName: "tranvia.fountain", source: GUION_TRANVIA });
    expect(analysisOf((await repo.get())!)).toEqual(analyzeScript(GUION_TRANVIA, OPCIONES_DEMO));
  });

  it("el título escrito por el usuario manda sobre el de la portada", async () => {
    const repo = new RepositorioFalso();
    await createProjectFromScript(repo, { title: "  Mi corto  ", fileName: "a.fountain", source: GUION_TRANVIA });
    expect(repo.guardado!.title).toBe("Mi corto");
  });

  it("sin portada ni título, usa el nombre del archivo", async () => {
    const repo = new RepositorioFalso();
    await createProjectFromScript(repo, { fileName: "la_noche-larga.fountain", source: "INT. BAR - NOCHE\n\nEntra.\n" });
    expect(repo.guardado!.title).toBe("la noche larga");
  });

  it("el nombre de un PDF también sirve de título, sin la extensión", async () => {
    const repo = new RepositorioFalso();
    await createProjectFromScript(repo, { fileName: "Marea_baja.PDF", source: "INT. BAR - NOCHE\n\nEntra.\n" });
    expect(repo.guardado!.title).toBe("Marea baja");
  });

  it("si el nombre del archivo no deja nada, 'Sin título'", async () => {
    const repo = new RepositorioFalso();
    await createProjectFromScript(repo, { fileName: ".txt", source: "INT. BAR - NOCHE\n\nEntra.\n" });
    expect(repo.guardado!.title).toBe("Sin título");
  });

  it("rechaza un texto sin escenas y no guarda nada", async () => {
    const repo = new RepositorioFalso();
    const result = await createProjectFromScript(repo, { fileName: "lista.txt", source: "Comprar pan\nLlamar a Luis" });
    expect(result.ok).toBe(false);
    expect(!result.ok && result.error).toMatch(/ninguna escena/);
    expect(repo.guardado).toBeNull();
  });

  it.each([
    [{ fileName: "a.fountain", source: "" }, /vacío/],
    [{ fileName: "a.fountain", source: "x".repeat(MAX_SOURCE_CHARS + 1) }, /demasiado largo/],
    [{ fileName: "  ", source: "INT. BAR - DÍA\n\nx\n" }, /nombre del archivo/],
    [{ title: "t".repeat(201), fileName: "a.fountain", source: "INT. BAR - DÍA\n\nx\n" }, /200 caracteres/],
  ])("valida la entrada %#", async (input, mensaje) => {
    const repo = new RepositorioFalso();
    const result = await createProjectFromScript(repo, input);
    expect(result.ok).toBe(false);
    expect(!result.ok && result.error).toMatch(mensaje);
    expect(repo.guardado).toBeNull();
  });
});

describe("analysisOf", () => {
  it("si una localización no tiene sitio, se agrupa por su propio nombre", () => {
    const analysis = analysisOf({
      id: "p",
      title: "T",
      eighthsPerDay: 32,
      maxLocationsPerDay: 2,
      scenes: [
        {
          id: "s1",
          order: 1,
          heading: "INT. BAR - DÍA",
          intExt: "INT",
          timeOfDay: "DIA",
          eighths: 2,
          setName: "BAR",
          elements: [
            { kind: "action", text: "Entra." },
            { kind: "character", text: "ANA (O.S.)" },
            { kind: "dialogue", text: "Hola." },
            { kind: "character", text: "ana" },
          ],
        },
      ],
    });
    expect(analysis.places[0].location).toBe("BAR");
    expect(analysis.scenes[0].characters).toEqual(["ANA"]);
    expect(analysis.scenes[0].synopsis).toBe("Entra.");
  });
});
