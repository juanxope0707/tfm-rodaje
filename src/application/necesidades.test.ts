import { beforeEach, describe, expect, it } from "vitest";
import {
  addManualNeed,
  decideSuggestion,
  removeNeed,
  setNeedStatus,
} from "./necesidades";
import { RepositorioEnMemoria } from "./__fixtures__/repositorio-necesidades";

const PROYECTO = "11111111-1111-4111-8111-111111111111";
const ESCENA = "22222222-2222-4222-8222-222222222222";
const OTRA_ESCENA = "33333333-3333-4333-8333-333333333333";
const AJENA = "44444444-4444-4444-8444-444444444444";

let repo: RepositorioEnMemoria;
const escenas = [ESCENA, OTRA_ESCENA];

beforeEach(() => {
  repo = new RepositorioEnMemoria();
});

describe("addManualNeed", () => {
  it("guarda la necesidad como explícita, sin cita, en la escena elegida", async () => {
    const r = await addManualNeed(repo, PROYECTO, escenas, {
      sceneId: ESCENA,
      category: "attrezzo",
      description: "  Taza de café  ",
    });
    expect(r).toEqual({ ok: true, id: expect.any(String) });
    expect(await repo.list(PROYECTO)).toEqual([
      expect.objectContaining({
        sceneId: ESCENA,
        category: "attrezzo",
        description: "Taza de café",
        origin: "explicita",
        status: "pendiente",
      }),
    ]);
  });

  it("rechaza una escena que no es del proyecto", async () => {
    const r = await addManualNeed(repo, PROYECTO, escenas, { sceneId: AJENA, category: "attrezzo", description: "Taza" });
    expect(r).toEqual({ ok: false, error: "Esa escena no es de este proyecto." });
    expect(repo.filas).toHaveLength(0);
  });

  it("rechaza un departamento que no existe", async () => {
    const r = await addManualNeed(repo, PROYECTO, escenas, { sceneId: ESCENA, category: "catering", description: "Bocadillos" });
    expect(r.ok).toBe(false);
  });

  it("rechaza una descripción vacía o demasiado larga", async () => {
    const vacia = await addManualNeed(repo, PROYECTO, escenas, { sceneId: ESCENA, category: "attrezzo", description: "   " });
    expect(vacia).toEqual({ ok: false, error: "Escribe qué hace falta." });
    const larga = await addManualNeed(repo, PROYECTO, escenas, {
      sceneId: ESCENA,
      category: "attrezzo",
      description: "x".repeat(301),
    });
    expect(larga).toEqual({ ok: false, error: "La descripción no puede pasar de 300 caracteres." });
  });
});

describe("setNeedStatus", () => {
  it("marca una necesidad como conseguida y la desmarca", async () => {
    const r = await addManualNeed(repo, PROYECTO, escenas, { sceneId: ESCENA, category: "vestuario", description: "Abrigo" });
    const id = r.ok ? r.id : "";
    expect(await setNeedStatus(repo, PROYECTO, id, true)).toBe(true);
    expect((await repo.list(PROYECTO))[0].status).toBe("conseguida");
    expect(await setNeedStatus(repo, PROYECTO, id, false)).toBe(true);
    expect((await repo.list(PROYECTO))[0].status).toBe("pendiente");
  });

  it("no toca nada si el identificador no es válido o no existe", async () => {
    expect(await setNeedStatus(repo, PROYECTO, "no-es-un-uuid", true)).toBe(false);
    expect(await setNeedStatus(repo, "tampoco", AJENA, true)).toBe(false);
    expect(await setNeedStatus(repo, PROYECTO, AJENA, true)).toBe(false);
  });
});

describe("removeNeed", () => {
  it("borra una necesidad del proyecto", async () => {
    const r = await addManualNeed(repo, PROYECTO, escenas, { sceneId: ESCENA, category: "animales", description: "Perro" });
    expect(await removeNeed(repo, PROYECTO, r.ok ? r.id : "")).toBe(true);
    expect(repo.filas).toHaveLength(0);
  });

  it("no hace nada con un identificador no válido", async () => {
    expect(await removeNeed(repo, PROYECTO, "x")).toBe(false);
  });
});

describe("decideSuggestion (RF-04: aceptar o descartar una sugerencia de las reglas)", () => {
  const guion = [
    {
      id: ESCENA,
      intExt: "EXT" as const,
      timeOfDay: "NOCHE" as const,
      elements: [{ kind: "action" as const, text: "Un perro cruza la calle." }],
    },
    { id: OTRA_ESCENA, intExt: "INT" as const, timeOfDay: "DIA" as const, elements: [] },
  ];

  it("al aceptar, la guarda como sugerida y aceptada, con la frase de la que sale", async () => {
    expect(await decideSuggestion(repo, PROYECTO, guion, { sceneId: ESCENA, rule: "animales" }, true)).toBe(true);
    expect(await repo.list(PROYECTO)).toEqual([
      expect.objectContaining({
        sceneId: ESCENA,
        category: "animales",
        description: "Adiestrador o cuidador del animal",
        origin: "sugerida",
        accepted: true,
        sourceQuote: "Un perro cruza la calle.",
      }),
    ]);
  });

  it("al descartar, guarda la decisión sin aceptarla, para que no vuelva a salir", async () => {
    expect(await decideSuggestion(repo, PROYECTO, guion, { sceneId: ESCENA, rule: "exterior-noche" }, false)).toBe(true);
    const [fila] = await repo.list(PROYECTO);
    expect(fila).toMatchObject({ category: "iluminacion", origin: "sugerida", accepted: false });
    expect(fila.sourceQuote).toBeUndefined();
  });

  it("no la guarda dos veces si ya se decidió", async () => {
    await decideSuggestion(repo, PROYECTO, guion, { sceneId: ESCENA, rule: "animales" }, true);
    expect(await decideSuggestion(repo, PROYECTO, guion, { sceneId: ESCENA, rule: "animales" }, false)).toBe(true);
    expect(repo.filas).toHaveLength(1);
    expect(repo.filas[0].accepted).toBe(true);
  });

  it("rechaza una sugerencia que las reglas no dan para esa escena, o un proyecto no válido", async () => {
    expect(await decideSuggestion(repo, PROYECTO, guion, { sceneId: OTRA_ESCENA, rule: "animales" }, true)).toBe(false);
    expect(await decideSuggestion(repo, PROYECTO, guion, { sceneId: AJENA, rule: "animales" }, true)).toBe(false);
    expect(await decideSuggestion(repo, PROYECTO, guion, { sceneId: ESCENA, rule: "inventada" }, true)).toBe(false);
    expect(await decideSuggestion(repo, "x", guion, { sceneId: ESCENA, rule: "animales" }, true)).toBe(false);
    expect(repo.filas).toHaveLength(0);
  });
});
