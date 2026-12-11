import { describe, expect, it } from "vitest";
import { needsByCategory, needsByDay, needsByLocation, needsProgress, type GroupableNeed } from "./needs";

interface Item extends GroupableNeed {
  text: string;
}

const need = (text: string, sceneId: string, category: string, obtained = false): Item => ({
  text,
  sceneId,
  category,
  obtained,
});

const taza = need("taza", "e1", "attrezzo", true);
const abrigo = need("abrigo", "e1", "vestuario");
const perro = need("perro", "e2", "animales");
const linterna = need("linterna", "e3", "attrezzo");

const textos = (items: Item[]) => items.map((n) => n.text);

describe("needsProgress", () => {
  it("cuenta las conseguidas sobre el total", () => {
    expect(needsProgress([taza, abrigo, perro])).toEqual({ obtained: 1, total: 3 });
  });

  it("sin necesidades da cero de cero", () => {
    expect(needsProgress([])).toEqual({ obtained: 0, total: 0 });
  });
});

describe("needsByCategory", () => {
  it("agrupa por departamento en el orden dado y salta los vacíos", () => {
    const grupos = needsByCategory([taza, abrigo, perro, linterna], ["vestuario", "maquillaje", "attrezzo", "animales"]);
    expect(grupos.map((g) => g.key)).toEqual(["vestuario", "attrezzo", "animales"]);
    expect(textos(grupos[1].items)).toEqual(["taza", "linterna"]);
    expect(grupos[1]).toMatchObject({ obtained: 1, total: 2 });
  });

  it("los departamentos que no están en el orden van al final, por nombre", () => {
    const grupos = needsByCategory([perro, taza, abrigo], ["vestuario"]);
    expect(grupos.map((g) => g.key)).toEqual(["vestuario", "animales", "attrezzo"]);
  });
});

describe("needsByLocation", () => {
  const escenas = [
    { id: "e1", place: "CASA DE ANA" },
    { id: "e2", place: "PLAYA" },
    { id: "e3", place: "CASA DE ANA" },
  ];

  it("agrupa por sitio en el orden del guion", () => {
    const grupos = needsByLocation([perro, linterna, taza, abrigo], escenas);
    expect(grupos.map((g) => g.key)).toEqual(["CASA DE ANA", "PLAYA"]);
    expect(textos(grupos[0].items)).toEqual(["linterna", "taza", "abrigo"]);
    expect(grupos[0]).toMatchObject({ obtained: 1, total: 3 });
  });

  it("deja fuera las necesidades de escenas que no existen", () => {
    expect(needsByLocation([need("x", "e9", "attrezzo")], escenas)).toEqual([]);
  });
});

describe("needsByDay", () => {
  const plan = [
    { number: 1, sceneIds: ["e2"] },
    { number: 2, sceneIds: ["e1", "e3"] },
  ];

  it("agrupa por jornada de rodaje", () => {
    const grupos = needsByDay([taza, perro, linterna, abrigo], plan);
    expect(grupos.map((g) => g.key)).toEqual([1, 2]);
    expect(textos(grupos[0].items)).toEqual(["perro"]);
    expect(textos(grupos[1].items)).toEqual(["taza", "linterna", "abrigo"]);
  });

  it("salta las jornadas sin necesidades y las escenas que no están en el plan", () => {
    const grupos = needsByDay([perro, need("x", "e9", "attrezzo")], plan);
    expect(grupos.map((g) => g.key)).toEqual([1]);
  });
});
