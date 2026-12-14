import { z } from "zod";
import type { GeoPoint } from "@/domain/locations";

/**
 * Sitios reales de un proyecto guardado (RF-05, RF-09). Un sitio real (`places`) agrupa uno o varios
 * decorados del guion (`sets`); el desglose, los días estimados y el plan se recalculan agrupando por
 * sitio, así que juntar dos decorados es moverlos al mismo sitio. Los casos de uso solo hablan con los
 * puertos: el adaptador de Supabase va con la sesión del usuario (RLS) y el mapa con OpenStreetMap.
 */

// ── Modelo y puertos ────────────────────────────────────────────────────────

export interface StoredPlace {
  id: string;
  name: string;
  address?: string;
  latitude?: number;
  longitude?: number;
  isPublicRoad: boolean;
  /** Decorados del guion que se ruedan aquí. Un sitio sin decorados se guarda para poder volver a él. */
  sets: { id: string; name: string }[];
}

export interface PlaceChanges {
  name: string;
  address: string | null;
  latitude: number | null;
  longitude: number | null;
  isPublicRoad: boolean;
}

export interface PlaceRepository {
  list(projectId: string): Promise<StoredPlace[]>;
  /** Devuelve false si no existe o no es del usuario. */
  update(projectId: string, placeId: string, changes: PlaceChanges): Promise<boolean>;
  create(projectId: string, name: string): Promise<string>;
  moveSet(projectId: string, setId: string, placeId: string): Promise<boolean>;
}

/** Busca una dirección en un mapa. null si no la encuentra; lanza si el servicio no responde. */
export interface Geocoder {
  locate(address: string): Promise<GeoPoint | null>;
}

// ── Casos de uso ────────────────────────────────────────────────────────────

const Id = z.string().uuid();

const PlaceInput = z.object({
  placeId: z.string(),
  name: z
    .string()
    .trim()
    .min(1, "Escribe el nombre del sitio.")
    .max(200, "El nombre no puede pasar de 200 caracteres."),
  address: z.string().trim().max(500, "La dirección no puede pasar de 500 caracteres."),
  isPublicRoad: z.boolean(),
});
export type PlaceInput = z.input<typeof PlaceInput>;

export type UpdatePlaceResult = { ok: true; aviso?: string } | { ok: false; error: string };

const sameName = (a: string, b: string) =>
  a.replace(/\s+/g, " ").trim().toLocaleLowerCase("es") === b.replace(/\s+/g, " ").trim().toLocaleLowerCase("es");

/**
 * RF-09: el organizador pone el nombre del sitio real, su dirección y si está en la vía pública (RF-05,
 * aviso de permiso). La dirección se busca en el mapa solo si cambia o aún no tiene punto; si el mapa no
 * la encuentra o no responde, se guarda igual, sin punto, y se explica.
 */
export async function updatePlace(
  deps: { repo: PlaceRepository; geocoder: Geocoder },
  projectId: string,
  input: PlaceInput,
): Promise<UpdatePlaceResult> {
  const parsed = PlaceInput.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };
  const { placeId, name, isPublicRoad } = parsed.data;
  const address = parsed.data.address || null;

  const places = Id.safeParse(projectId).success ? await deps.repo.list(projectId) : [];
  const current = places.find((p) => p.id === placeId);
  if (!current) return { ok: false, error: "No se encuentra esa localización." };
  if (places.some((p) => p.id !== placeId && sameName(p.name, name))) {
    return {
      ok: false,
      error: "Ya hay otra localización con ese nombre. Para rodarlas en el mismo sitio, mueve allí sus decorados.",
    };
  }

  let point: GeoPoint | null = null;
  let aviso: string | undefined;
  const hasPoint = current.latitude !== undefined && current.longitude !== undefined;
  if (address && address === current.address && hasPoint) {
    point = { latitude: current.latitude!, longitude: current.longitude! };
  } else if (address) {
    try {
      point = await deps.geocoder.locate(address);
      if (!point) {
        aviso = "Dirección guardada, pero no la encuentro en el mapa. Prueba con la calle, el número y la ciudad.";
      }
    } catch {
      aviso = "Dirección guardada. El mapa no responde ahora: vuelve a guardarla más tarde para situarla.";
    }
  }

  const saved = await deps.repo.update(projectId, placeId, {
    name,
    address,
    latitude: point?.latitude ?? null,
    longitude: point?.longitude ?? null,
    isPublicRoad,
  });
  if (!saved) return { ok: false, error: "No se encuentra esa localización." };
  return aviso ? { ok: true, aviso } : { ok: true };
}

/**
 * RF-05: decide en qué sitio real se rueda un decorado. Moverlo a otro sitio junta sus escenas con las
 * de allí (se suman y se recalculan los días); "nuevo" lo separa en un sitio con su propio nombre.
 */
export async function moveSet(
  repo: PlaceRepository,
  projectId: string,
  input: { setId: string; target: string },
): Promise<boolean> {
  if (!Id.safeParse(projectId).success) return false;
  const places = await repo.list(projectId);
  const from = places.find((p) => p.sets.some((s) => s.id === input.setId));
  if (!from) return false;
  const set = from.sets.find((s) => s.id === input.setId)!;

  let target = input.target;
  if (target === "nuevo") {
    target = places.find((p) => sameName(p.name, set.name))?.id ?? (await repo.create(projectId, set.name));
  } else if (!places.some((p) => p.id === target)) {
    return false;
  }
  if (target === from.id) return true;
  return repo.moveSet(projectId, set.id, target);
}
