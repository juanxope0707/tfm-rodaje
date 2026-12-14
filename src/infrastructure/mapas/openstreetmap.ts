import { z } from "zod";
import type { Geocoder } from "@/application/localizaciones";
import { mapBox, type GeoPoint } from "@/domain/locations";

/**
 * Mapa con OpenStreetMap (ADR-019): gratis y sin clave. Dos piezas:
 * - `GeocodificadorNominatim`, adaptador del puerto Geocoder sobre la búsqueda de Nominatim. Su política
 *   de uso pide identificar la aplicación, no pasar de una petición por segundo y guardar los resultados:
 *   solo se llama cuando el organizador guarda una dirección nueva, y el punto se guarda en `places`.
 * - `mapaIncrustado` y `enlaceMapa`, las direcciones del mapa que se enseña y del que se abre aparte.
 */

const NOMINATIM = "https://nominatim.openstreetmap.org/search";
const AGENTE = "DelGuionAlRodaje/1.0 (TFM; localizaciones de rodaje)";

const Resultado = z.array(z.object({ lat: z.coerce.number().min(-90).max(90), lon: z.coerce.number().min(-180).max(180) }));

type Buscar = (url: string, init: RequestInit) => Promise<Response>;

export class GeocodificadorNominatim implements Geocoder {
  constructor(
    private readonly buscar: Buscar = fetch,
    private readonly msMaximo = 8000,
  ) {}

  async locate(address: string): Promise<GeoPoint | null> {
    const url = `${NOMINATIM}?${new URLSearchParams({ q: address, format: "jsonv2", limit: "1", "accept-language": "es" })}`;
    const res = await this.buscar(url, {
      headers: { "User-Agent": AGENTE, Accept: "application/json" },
      signal: AbortSignal.timeout(this.msMaximo),
    });
    if (!res.ok) throw new Error(`Nominatim respondió ${res.status}`);
    const [primero] = Resultado.parse(await res.json());
    return primero ? { latitude: primero.lat, longitude: primero.lon } : null;
  }
}

/** Mapa de OpenStreetMap para un `<iframe>`, centrado en el punto y con su marcador. */
export function mapaIncrustado(punto: GeoPoint): string {
  const c = mapBox(punto);
  const params = new URLSearchParams({
    bbox: [c.west, c.south, c.east, c.north].join(","),
    layer: "mapnik",
    marker: `${punto.latitude},${punto.longitude}`,
  });
  return `https://www.openstreetmap.org/export/embed.html?${params}`;
}

/** El mismo sitio en openstreetmap.org, para abrirlo aparte o sacar la ruta. */
export function enlaceMapa(punto: GeoPoint): string {
  const { latitude: lat, longitude: lon } = punto;
  return `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lon}#map=17/${lat}/${lon}`;
}
