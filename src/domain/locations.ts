import type { IntExt } from "./script";

/**
 * Localizaciones reales (RF-05, RF-09). Funciones puras: el aviso de permiso y el recuadro del mapa.
 * Los días por localización salen de `estimateLocations` (schedule.ts), que agrupa por sitio real.
 */

/** Palabras de un encabezado que suelen indicar la vía pública. Sin tildes: se comparan normalizadas. */
const PUBLIC_ROAD_WORDS = [
  "CALLE",
  "PLAZA",
  "AVENIDA",
  "PASEO",
  "CARRETERA",
  "AUTOPISTA",
  "AUTOVIA",
  "RONDA",
  "GLORIETA",
  "ROTONDA",
  "CRUCE",
  "ACERA",
  "PARQUE",
  "PLAYA",
  "PUERTO",
  "MUELLE",
  "PUENTE",
  "PARADA",
  "ESTACION",
  "CAMINO",
];

function normalize(text: string): string {
  return text
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toUpperCase();
}

/** Si el nombre de un decorado tiene pinta de vía pública (palabras enteras, sin tildes ni mayúsculas). */
export function looksLikePublicRoad(name: string): boolean {
  const words = normalize(name).split(/[^A-Z0-9]+/);
  return PUBLIC_ROAD_WORDS.some((w) => words.includes(w));
}

export interface PermitPlace {
  /** Lo marca el organizador: el sitio real está en la calle, una plaza, una playa… */
  isPublicRoad: boolean;
  scenes: { intExt: IntExt; setName: string }[];
}

/**
 * Aviso de permiso de rodaje (RF-05). Solo los exteriores (también INT/EXT) pueden necesitarlo:
 * - "permiso": el organizador dice que es vía pública; puede hacer falta permiso del ayuntamiento.
 * - "revisar": no está marcado, pero algún exterior se llama como una calle, una plaza…
 * La app solo avisa: tramitar el permiso queda fuera de alcance (especificación, sección 3).
 */
export function permitNotice(place: PermitPlace): "permiso" | "revisar" | null {
  const exteriors = place.scenes.filter((s) => s.intExt !== "INT");
  if (exteriors.length === 0) return null;
  if (place.isPublicRoad) return "permiso";
  return exteriors.some((s) => looksLikePublicRoad(s.setName)) ? "revisar" : null;
}

export interface GeoPoint {
  latitude: number;
  longitude: number;
}

export interface MapBox {
  west: number;
  south: number;
  east: number;
  north: number;
}

const METERS_PER_DEGREE = 111_320;
const round = (n: number) => Math.round(n * 1e6) / 1e6;

/**
 * Recuadro alrededor de un punto para enseñar el mapa (RF-09). Un grado de longitud mide menos lejos
 * del ecuador, así que se ensancha; cerca de los polos se limita para no dividir entre cero.
 */
export function mapBox(point: GeoPoint, radiusMeters = 400): MapBox {
  const dLat = radiusMeters / METERS_PER_DEGREE;
  const cos = Math.cos((Math.min(Math.abs(point.latitude), 85) * Math.PI) / 180);
  const dLon = dLat / cos;
  return {
    west: round(Math.max(-180, point.longitude - dLon)),
    south: round(Math.max(-90, point.latitude - dLat)),
    east: round(Math.min(180, point.longitude + dLon)),
    north: round(Math.min(90, point.latitude + dLat)),
  };
}
