import { beforeEach, describe, expect, it } from "vitest";
import { moveSet, updatePlace, type Geocoder, type PlaceChanges, type PlaceRepository, type StoredPlace } from "./localizaciones";

const PROYECTO = "11111111-1111-4111-8111-111111111111";
const CASA = "22222222-2222-4222-8222-222222222222";
const PISO = "33333333-3333-4333-8333-333333333333";
const COCINA = "44444444-4444-4444-8444-444444444444";
const SALON = "55555555-5555-4555-8555-555555555555";
const DORMITORIO = "66666666-6666-4666-8666-666666666666";
const AJENO = "77777777-7777-4777-8777-777777777777";

/** Doble del puerto en memoria. */
class LugaresEnMemoria implements PlaceRepository {
  lugares: StoredPlace[] = [];
  private siguiente = 1;

  async list(projectId: string) {
    return projectId === PROYECTO ? structuredClone(this.lugares) : [];
  }
  async update(projectId: string, placeId: string, c: PlaceChanges) {
    const l = this.lugares.find((x) => x.id === placeId);
    if (projectId !== PROYECTO || !l) return false;
    Object.assign(l, {
      name: c.name,
      address: c.address ?? undefined,
      latitude: c.latitude ?? undefined,
      longitude: c.longitude ?? undefined,
      isPublicRoad: c.isPublicRoad,
    });
    return true;
  }
  async create(_projectId: string, name: string) {
    const id = `00000000-0000-4000-8000-${String(this.siguiente++).padStart(12, "0")}`;
    this.lugares.push({ id, name, isPublicRoad: false, sets: [] });
    return id;
  }
  async moveSet(_projectId: string, setId: string, placeId: string) {
    const set = this.lugares.flatMap((l) => l.sets).find((s) => s.id === setId)!;
    for (const l of this.lugares) l.sets = l.sets.filter((s) => s.id !== setId);
    this.lugares.find((l) => l.id === placeId)!.sets.push(set);
    return true;
  }
}

class GeocodificadorFalso implements Geocoder {
  llamadas: string[] = [];
  constructor(private respuesta: { latitude: number; longitude: number } | null | Error = { latitude: 40.4, longitude: -3.7 }) {}
  async locate(address: string) {
    this.llamadas.push(address);
    if (this.respuesta instanceof Error) throw this.respuesta;
    return this.respuesta;
  }
}

let repo: LugaresEnMemoria;

beforeEach(() => {
  repo = new LugaresEnMemoria();
  repo.lugares = [
    {
      id: CASA,
      name: "CASA DE ANA",
      isPublicRoad: false,
      sets: [
        { id: COCINA, name: "CASA DE ANA - COCINA" },
        { id: SALON, name: "CASA DE ANA - SALÓN" },
      ],
    },
    { id: PISO, name: "PISO DE LUIS", isPublicRoad: false, sets: [{ id: DORMITORIO, name: "PISO DE LUIS - DORMITORIO" }] },
  ];
});

const casa = () => repo.lugares.find((l) => l.id === CASA)!;

describe("updatePlace", () => {
  it("guarda el nombre, la dirección con su punto en el mapa y si es vía pública", async () => {
    const geo = new GeocodificadorFalso();
    const r = await updatePlace({ repo, geocoder: geo }, PROYECTO, {
      placeId: CASA,
      name: "  Piso de la abuela  ",
      address: " Calle Mayor 3, Madrid ",
      isPublicRoad: true,
    });
    expect(r).toEqual({ ok: true });
    expect(geo.llamadas).toEqual(["Calle Mayor 3, Madrid"]);
    expect(casa()).toMatchObject({
      name: "Piso de la abuela",
      address: "Calle Mayor 3, Madrid",
      latitude: 40.4,
      longitude: -3.7,
      isPublicRoad: true,
    });
  });

  it("no vuelve a buscar en el mapa si la dirección no cambia y ya tiene punto", async () => {
    Object.assign(casa(), { address: "Calle Mayor 3", latitude: 1, longitude: 2 });
    const geo = new GeocodificadorFalso();
    await updatePlace({ repo, geocoder: geo }, PROYECTO, { placeId: CASA, name: "CASA DE ANA", address: "Calle Mayor 3", isPublicRoad: false });
    expect(geo.llamadas).toEqual([]);
    expect(casa()).toMatchObject({ latitude: 1, longitude: 2 });
  });

  it("vuelve a buscar una dirección que se guardó sin punto", async () => {
    Object.assign(casa(), { address: "Calle Mayor 3" });
    const geo = new GeocodificadorFalso();
    await updatePlace({ repo, geocoder: geo }, PROYECTO, { placeId: CASA, name: "CASA DE ANA", address: "Calle Mayor 3", isPublicRoad: false });
    expect(geo.llamadas).toEqual(["Calle Mayor 3"]);
    expect(casa().latitude).toBe(40.4);
  });

  it("quita la dirección y el punto si se deja vacía", async () => {
    Object.assign(casa(), { address: "Calle Mayor 3", latitude: 1, longitude: 2 });
    const geo = new GeocodificadorFalso();
    await updatePlace({ repo, geocoder: geo }, PROYECTO, { placeId: CASA, name: "CASA DE ANA", address: "   ", isPublicRoad: false });
    expect(geo.llamadas).toEqual([]);
    expect(casa()).toMatchObject({ address: undefined, latitude: undefined, longitude: undefined });
  });

  it("guarda la dirección sin punto y lo explica si el mapa no la encuentra", async () => {
    const r = await updatePlace({ repo, geocoder: new GeocodificadorFalso(null) }, PROYECTO, {
      placeId: CASA,
      name: "CASA DE ANA",
      address: "Por ahí",
      isPublicRoad: false,
    });
    expect(r).toEqual({ ok: true, aviso: expect.stringContaining("no la encuentro en el mapa") });
    expect(casa()).toMatchObject({ address: "Por ahí", latitude: undefined });
  });

  it("guarda la dirección sin punto si el mapa no responde", async () => {
    const r = await updatePlace({ repo, geocoder: new GeocodificadorFalso(new Error("timeout")) }, PROYECTO, {
      placeId: CASA,
      name: "CASA DE ANA",
      address: "Calle Mayor 3",
      isPublicRoad: false,
    });
    expect(r).toEqual({ ok: true, aviso: expect.stringContaining("El mapa no responde") });
    expect(casa().address).toBe("Calle Mayor 3");
  });

  it("rechaza un nombre que ya tiene otra localización del proyecto", async () => {
    const r = await updatePlace({ repo, geocoder: new GeocodificadorFalso() }, PROYECTO, {
      placeId: CASA,
      name: "piso de  luis",
      address: "",
      isPublicRoad: false,
    });
    expect(r).toEqual({ ok: false, error: expect.stringContaining("Ya hay otra localización") });
    expect(casa().name).toBe("CASA DE ANA");
  });

  it("deja cambiar solo las mayúsculas del propio nombre", async () => {
    const r = await updatePlace({ repo, geocoder: new GeocodificadorFalso() }, PROYECTO, {
      placeId: CASA,
      name: "Casa de Ana",
      address: "",
      isPublicRoad: false,
    });
    expect(r).toEqual({ ok: true });
  });

  it("rechaza nombres vacíos o largos y direcciones largas", async () => {
    const deps = { repo, geocoder: new GeocodificadorFalso() };
    const base = { placeId: CASA, address: "", isPublicRoad: false };
    expect(await updatePlace(deps, PROYECTO, { ...base, name: "  " })).toEqual({ ok: false, error: "Escribe el nombre del sitio." });
    expect((await updatePlace(deps, PROYECTO, { ...base, name: "x".repeat(201) })).ok).toBe(false);
    expect((await updatePlace(deps, PROYECTO, { ...base, name: "Casa", address: "x".repeat(501) })).ok).toBe(false);
  });

  it("rechaza una localización que no es del proyecto o un identificador raro", async () => {
    const deps = { repo, geocoder: new GeocodificadorFalso() };
    const datos = { name: "Casa", address: "", isPublicRoad: false };
    expect(await updatePlace(deps, PROYECTO, { ...datos, placeId: AJENO })).toEqual({ ok: false, error: "No se encuentra esa localización." });
    expect((await updatePlace(deps, "no-es-un-uuid", { ...datos, placeId: CASA })).ok).toBe(false);
  });
});

describe("moveSet", () => {
  it("junta un decorado con otro sitio real", async () => {
    expect(await moveSet(repo, PROYECTO, { setId: DORMITORIO, target: CASA })).toBe(true);
    expect(casa().sets.map((s) => s.id)).toEqual([COCINA, SALON, DORMITORIO]);
  });

  it("separa un decorado en un sitio nuevo con su nombre", async () => {
    expect(await moveSet(repo, PROYECTO, { setId: SALON, target: "nuevo" })).toBe(true);
    const nuevo = repo.lugares.find((l) => l.name === "CASA DE ANA - SALÓN");
    expect(nuevo?.sets.map((s) => s.id)).toEqual([SALON]);
    expect(casa().sets.map((s) => s.id)).toEqual([COCINA]);
  });

  it("reutiliza el sitio con el nombre del decorado si ya existe", async () => {
    repo.lugares.push({ id: AJENO.replace("7", "8"), name: "CASA DE ANA - SALÓN", isPublicRoad: false, sets: [] });
    await moveSet(repo, PROYECTO, { setId: SALON, target: "nuevo" });
    expect(repo.lugares).toHaveLength(3);
  });

  it("no hace nada si el decorado ya está en ese sitio", async () => {
    expect(await moveSet(repo, PROYECTO, { setId: COCINA, target: CASA })).toBe(true);
    expect(casa().sets).toHaveLength(2);
  });

  it("rechaza decorados o sitios que no son del proyecto", async () => {
    expect(await moveSet(repo, PROYECTO, { setId: AJENO, target: CASA })).toBe(false);
    expect(await moveSet(repo, PROYECTO, { setId: COCINA, target: AJENO })).toBe(false);
    expect(await moveSet(repo, "otro", { setId: COCINA, target: CASA })).toBe(false);
  });
});
