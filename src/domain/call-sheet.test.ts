import { describe, expect, it } from "vitest";
import {
  isTokenShape,
  linkExpiry,
  linkState,
  personalSheet,
  type SheetDay,
  type SheetNeed,
  type SheetPerson,
  type SheetScene,
} from "./call-sheet";

const scene = (id: string, over: Partial<SheetScene> = {}): SheetScene => ({
  id,
  order: Number(id.replace(/\D/g, "")) || 1,
  heading: `INT. CASA - DÍA`,
  setName: "CASA",
  eighths: 8,
  characters: [],
  location: { name: "Casa de la abuela", address: "Calle Mayor 1" },
  ...over,
});

const need = (id: string, sceneId: string, over: Partial<SheetNeed> = {}): SheetNeed => ({
  id,
  sceneId,
  category: "attrezzo",
  description: `Necesidad ${id}`,
  status: "pendiente",
  ...over,
});

const ana: SheetPerson = { id: "p1", name: "Ana Ruiz", role: "Actriz", character: "ANA" };
const luis: SheetPerson = { id: "p2", name: "Luis Gil", role: "Sonido" };

const scenes = [
  scene("s1", { characters: ["ANA", "PEDRO"] }),
  scene("s2", { characters: ["PEDRO"], location: { name: "Playa", latitude: 43.4, longitude: -3.8 } }),
  scene("s3", { characters: ["ANA"], location: { name: "Playa", latitude: 43.4, longitude: -3.8 } }),
];
const days: SheetDay[] = [
  { number: 1, date: "2027-03-01", callTime: "08:00", wrapTime: "16:00", sceneIds: ["s1", "s2"] },
  { number: 2, date: "2027-03-02", callTime: "18:30", sceneIds: ["s3"] },
  { number: 3, sceneIds: [] },
];

describe("personalSheet", () => {
  it("a un intérprete le da solo las jornadas y escenas en las que sale su personaje", () => {
    const sheet = personalSheet(ana, days, scenes, []);
    expect(sheet.map((d) => d.number)).toEqual([1, 2]);
    expect(sheet[0].scenes.map((s) => s.id)).toEqual(["s1"]);
    expect(sheet[0]).toMatchObject({ date: "2027-03-01", callTime: "08:00", wrapTime: "16:00" });
    expect(sheet[1].wrapTime).toBeUndefined();
    expect(sheet[1].locations).toEqual([{ name: "Playa", latitude: 43.4, longitude: -3.8 }]);
  });

  it("al equipo técnico le da todas las jornadas con escenas, enteras, y sus sitios sin repetir", () => {
    const sheet = personalSheet(luis, days, scenes, []);
    expect(sheet.map((d) => d.number)).toEqual([1, 2]);
    expect(sheet[0].scenes.map((s) => s.id)).toEqual(["s1", "s2"]);
    expect(sheet[0].locations.map((l) => l.name)).toEqual(["Casa de la abuela", "Playa"]);
  });

  it("ignora escenas del plan que ya no existen", () => {
    const sheet = personalSheet(luis, [{ number: 1, sceneIds: ["fantasma", "s2"] }], scenes, []);
    expect(sheet[0].scenes.map((s) => s.id)).toEqual(["s2"]);
  });

  it("lo que le toca traer es lo que tiene asignado en las escenas de esa jornada", () => {
    const needs = [
      need("n1", "s2", { responsibleId: "p2" }),
      need("n2", "s3", { responsibleId: "p2" }),
      need("n3", "s1", { responsibleId: "otra" }),
    ];
    const sheet = personalSheet(luis, days, scenes, needs);
    expect(sheet[0].bring.map((n) => n.id)).toEqual(["n1"]);
    expect(sheet[1].bring.map((n) => n.id)).toEqual(["n2"]);
  });

  it("a un intérprete le enseña además el vestuario y maquillaje de sus escenas, sin repetir lo suyo", () => {
    const needs = [
      need("n1", "s1", { category: "vestuario" }),
      need("n2", "s1", { category: "maquillaje", responsibleId: "p1" }),
      need("n3", "s1", { category: "attrezzo" }),
      need("n4", "s2", { category: "vestuario" }),
    ];
    const sheet = personalSheet(ana, days, scenes, needs);
    expect(sheet[0].bring.map((n) => n.id)).toEqual(["n2"]);
    expect(sheet[0].forScenes.map((n) => n.id)).toEqual(["n1"]);
  });

  it("al equipo técnico no le añade el vestuario de las escenas", () => {
    const sheet = personalSheet(luis, days, scenes, [need("n1", "s1", { category: "vestuario" })]);
    expect(sheet[0].forScenes).toEqual([]);
  });

  it("un intérprete cuyo personaje no sale en el plan no tiene jornadas", () => {
    expect(personalSheet({ ...ana, character: "NADIE" }, days, scenes, [])).toEqual([]);
  });
});

describe("linkExpiry", () => {
  it("caduca siete días después de la última jornada con fecha, al final del día (UTC)", () => {
    expect(linkExpiry(["2027-03-02", undefined, "2027-03-01"])).toBe("2027-03-09T23:59:59.000Z");
  });

  it("sin ninguna fecha no se puede calcular", () => {
    expect(linkExpiry([undefined])).toBeNull();
    expect(linkExpiry([])).toBeNull();
  });
});

describe("linkState", () => {
  const now = new Date("2027-03-05T10:00:00Z");

  it("activo antes de caducar", () => {
    expect(linkState({ expiresAt: "2027-03-09T23:59:59.000Z" }, now)).toBe("activo");
  });

  it("caducado a partir de su fecha", () => {
    expect(linkState({ expiresAt: "2027-03-05T10:00:00.000Z" }, now)).toBe("caducado");
  });

  it("revocado manda sobre todo lo demás", () => {
    expect(linkState({ expiresAt: "2027-03-09T23:59:59.000Z", revokedAt: "2027-03-04T09:00:00Z" }, now)).toBe(
      "revocado",
    );
  });
});

describe("isTokenShape", () => {
  it("acepta 22 caracteres base64url (128 bits)", () => {
    expect(isTokenShape("abcdefghijklmnopqrstu-")).toBe(true);
    expect(isTokenShape("ABCDEFGHIJKLMNOPQRST_9")).toBe(true);
  });

  it("rechaza otras longitudes y caracteres", () => {
    expect(isTokenShape("corto")).toBe(false);
    expect(isTokenShape("abcdefghijklmnopqrstu=")).toBe(false);
    expect(isTokenShape("abcdefghijklmnopqrstuvw")).toBe(false);
  });
});
