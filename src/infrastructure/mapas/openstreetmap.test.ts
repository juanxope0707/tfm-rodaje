import { describe, expect, it } from "vitest";
import { enlaceMapa, GeocodificadorNominatim, mapaIncrustado } from "./openstreetmap";

function respuesta(cuerpo: unknown, status = 200) {
  return new Response(JSON.stringify(cuerpo), { status, headers: { "Content-Type": "application/json" } });
}

describe("GeocodificadorNominatim", () => {
  it("busca la dirección identificando la aplicación y devuelve el primer punto", async () => {
    const peticiones: { url: string; init: RequestInit }[] = [];
    const geo = new GeocodificadorNominatim(async (url, init) => {
      peticiones.push({ url, init });
      return respuesta([{ lat: "40.4168", lon: "-3.7038", display_name: "Puerta del Sol" }]);
    });
    expect(await geo.locate("Puerta del Sol, Madrid")).toEqual({ latitude: 40.4168, longitude: -3.7038 });

    const url = new URL(peticiones[0].url);
    expect(url.origin).toBe("https://nominatim.openstreetmap.org");
    expect(url.searchParams.get("q")).toBe("Puerta del Sol, Madrid");
    expect(url.searchParams.get("limit")).toBe("1");
    expect(new Headers(peticiones[0].init.headers).get("User-Agent")).toMatch(/DelGuionAlRodaje/);
    expect(peticiones[0].init.signal).toBeInstanceOf(AbortSignal);
  });

  it("devuelve null si no encuentra nada", async () => {
    const geo = new GeocodificadorNominatim(async () => respuesta([]));
    expect(await geo.locate("Ninguna parte")).toBeNull();
  });

  it("lanza si el servicio falla o responde sin la forma esperada", async () => {
    await expect(new GeocodificadorNominatim(async () => respuesta({}, 503)).locate("x")).rejects.toThrow("503");
    await expect(new GeocodificadorNominatim(async () => respuesta([{ lat: "999", lon: "0" }])).locate("x")).rejects.toThrow();
  });
});

describe("mapas", () => {
  const sol = { latitude: 40.4168, longitude: -3.7038 };

  it("incrusta el mapa con el recuadro y el marcador del punto", () => {
    const url = new URL(mapaIncrustado(sol));
    expect(url.origin + url.pathname).toBe("https://www.openstreetmap.org/export/embed.html");
    expect(url.searchParams.get("marker")).toBe("40.4168,-3.7038");
    const [oeste, sur, este, norte] = url.searchParams.get("bbox")!.split(",").map(Number);
    expect(oeste).toBeLessThan(sol.longitude);
    expect(este).toBeGreaterThan(sol.longitude);
    expect(sur).toBeLessThan(sol.latitude);
    expect(norte).toBeGreaterThan(sol.latitude);
  });

  it("enlaza al mismo punto en openstreetmap.org", () => {
    expect(enlaceMapa(sol)).toBe("https://www.openstreetmap.org/?mlat=40.4168&mlon=-3.7038#map=17/40.4168/-3.7038");
  });
});
