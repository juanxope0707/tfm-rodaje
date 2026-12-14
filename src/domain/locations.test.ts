import { describe, expect, it } from "vitest";
import { looksLikePublicRoad, mapBox, permitNotice } from "./locations";

describe("looksLikePublicRoad", () => {
  it.each(["CALLE MAYOR", "PLAZA DEL PUEBLO", "PARADA DEL TRANVÍA", "PASEO MARÍTIMO", "AUTOVIA A-6", "PLAYA", "PUENTE VIEJO"])(
    "reconoce %s como vía pública",
    (nombre) => {
      expect(looksLikePublicRoad(nombre)).toBe(true);
    },
  );

  it("no distingue mayúsculas ni tildes", () => {
    expect(looksLikePublicRoad("estacion de autobuses")).toBe(true);
    expect(looksLikePublicRoad("Autovía del Sur")).toBe(true);
  });

  it.each(["CASA DE ANA", "COCHE DE PEDRO", "BAR LA PARADITA", "CALLEJÓN SIN SALIDA"])("no marca %s", (nombre) => {
    expect(looksLikePublicRoad(nombre)).toBe(false);
  });
});

describe("permitNotice", () => {
  const exterior = { intExt: "EXT" as const, setName: "CASA DE ANA - JARDÍN" };
  const interior = { intExt: "INT" as const, setName: "CALLE MAYOR - PORTAL" };

  it("avisa del permiso si el organizador dice que es vía pública y se rueda en exterior", () => {
    expect(permitNotice({ isPublicRoad: true, scenes: [exterior] })).toBe("permiso");
  });

  it("cuenta INT/EXT como exterior", () => {
    expect(permitNotice({ isPublicRoad: true, scenes: [{ intExt: "INT/EXT", setName: "COCHE" }] })).toBe("permiso");
  });

  it("no avisa si todo se rueda dentro, aunque esté en la vía pública", () => {
    expect(permitNotice({ isPublicRoad: true, scenes: [interior] })).toBeNull();
  });

  it("pide revisar un exterior cuyo nombre parece de la vía pública y no está marcado", () => {
    const calle = { intExt: "EXT" as const, setName: "CALLE MAYOR - ACERA" };
    expect(permitNotice({ isPublicRoad: false, scenes: [exterior, calle] })).toBe("revisar");
  });

  it("no pide revisar un interior aunque su nombre parezca de la calle", () => {
    expect(permitNotice({ isPublicRoad: false, scenes: [interior] })).toBeNull();
  });

  it("no dice nada de un exterior privado", () => {
    expect(permitNotice({ isPublicRoad: false, scenes: [exterior] })).toBeNull();
  });

  it("no dice nada si no hay escenas", () => {
    expect(permitNotice({ isPublicRoad: true, scenes: [] })).toBeNull();
  });
});

describe("mapBox", () => {
  it("rodea el punto con el radio pedido, más ancho en longitud lejos del ecuador", () => {
    const caja = mapBox({ latitude: 40.4168, longitude: -3.7038 }, 400);
    expect(caja.south).toBeLessThan(40.4168);
    expect(caja.north).toBeGreaterThan(40.4168);
    expect(caja.north - 40.4168).toBeCloseTo(400 / 111_320, 5);
    // A 40° de latitud un grado de longitud mide menos, así que hacen falta más grados
    expect(caja.east - -3.7038).toBeGreaterThan(caja.north - 40.4168);
    expect(caja.west).toBeCloseTo(-3.7038 - (caja.east - -3.7038), 6);
  });

  it("usa 400 metros por defecto y redondea a seis decimales", () => {
    const caja = mapBox({ latitude: 0, longitude: 0 });
    expect(caja).toEqual({ west: -0.003593, south: -0.003593, east: 0.003593, north: 0.003593 });
  });

  it("no se rompe cerca de los polos ni se sale del mapa", () => {
    const caja = mapBox({ latitude: 89.9999, longitude: 179.999 }, 1000);
    expect(Number.isFinite(caja.east)).toBe(true);
    expect(caja.north).toBeLessThanOrEqual(90);
    expect(caja.east).toBeLessThanOrEqual(180);
    expect(mapBox({ latitude: -89.9999, longitude: -179.999 }, 1000).south).toBeGreaterThanOrEqual(-90);
    expect(mapBox({ latitude: -89.9999, longitude: -179.999 }, 1000).west).toBeGreaterThanOrEqual(-180);
  });
});
