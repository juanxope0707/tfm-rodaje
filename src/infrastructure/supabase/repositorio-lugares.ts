import "server-only";
import { z } from "zod";
import type { PlaceChanges, PlaceRepository, StoredPlace } from "@/application/localizaciones";
import { supabaseServidor, type ClienteSupabase } from "./servidor";

/**
 * Adaptador de PlaceRepository sobre `places` y `sets` (migración inicial). Va con la sesión del usuario:
 * la RLS deja ver y tocar solo los sitios de sus proyectos, y la clave foránea compuesta
 * (place_id, project_id) impide rodar un decorado en el sitio de otro proyecto.
 */

const LugarFila = z.object({
  id: z.string(),
  name: z.string(),
  address: z.string().nullable(),
  latitude: z.number().nullable(),
  longitude: z.number().nullable(),
  is_public_road: z.boolean(),
  sets: z.array(z.object({ id: z.string(), name: z.string() })),
});

export class RepositorioLugaresSupabase implements PlaceRepository {
  /** Por defecto, la sesión del usuario (RLS). La hoja pública pasa el cliente de servidor (ADR-022). */
  constructor(private readonly cliente: () => Promise<ClienteSupabase> = supabaseServidor) {}

  async list(projectId: string): Promise<StoredPlace[]> {
    if (!z.string().uuid().safeParse(projectId).success) return [];
    const supabase = await this.cliente();
    const { data, error } = await supabase
      .from("places")
      .select("id, name, address, latitude, longitude, is_public_road, sets(id, name)")
      .eq("project_id", projectId)
      .order("created_at");
    if (error) throw new Error(`No se pudieron leer las localizaciones: ${error.message}`);
    return z
      .array(LugarFila)
      .parse(data)
      .map((f) => ({
        id: f.id,
        name: f.name,
        ...(f.address ? { address: f.address } : {}),
        ...(f.latitude !== null && f.longitude !== null ? { latitude: f.latitude, longitude: f.longitude } : {}),
        isPublicRoad: f.is_public_road,
        sets: [...f.sets].sort((a, b) => a.name.localeCompare(b.name, "es")),
      }));
  }

  async update(projectId: string, placeId: string, c: PlaceChanges): Promise<boolean> {
    const supabase = await this.cliente();
    const { data, error } = await supabase
      .from("places")
      .update({
        name: c.name,
        address: c.address,
        latitude: c.latitude,
        longitude: c.longitude,
        is_public_road: c.isPublicRoad,
      })
      .eq("project_id", projectId)
      .eq("id", placeId)
      .select("id");
    if (error) throw new Error(`No se pudo guardar la localización: ${error.message}`);
    return (data ?? []).length > 0;
  }

  async create(projectId: string, name: string): Promise<string> {
    const supabase = await this.cliente();
    const { data, error } = await supabase.from("places").insert({ project_id: projectId, name }).select("id").single();
    if (error) throw new Error(`No se pudo crear la localización: ${error.message}`);
    return z.string().uuid().parse(data.id);
  }

  async moveSet(projectId: string, setId: string, placeId: string): Promise<boolean> {
    const supabase = await this.cliente();
    const { data, error } = await supabase
      .from("sets")
      .update({ place_id: placeId })
      .eq("project_id", projectId)
      .eq("id", setId)
      .select("id");
    if (error) throw new Error(`No se pudo mover el decorado: ${error.message}`);
    return (data ?? []).length > 0;
  }
}
