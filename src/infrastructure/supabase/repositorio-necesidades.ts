import "server-only";
import { z } from "zod";
import {
  NEED_CATEGORIES,
  type NeedRepository,
  type NeedStatus,
  type NewNeed,
  type StoredNeed,
} from "@/application/necesidades";
import type { NeedAssigner } from "@/application/hojas";
import { supabaseServidor, type ClienteSupabase } from "./servidor";

/**
 * Adaptador de NeedRepository sobre la tabla `needs` (migración inicial). Va con la sesión del
 * usuario: la RLS deja ver y tocar solo las necesidades de sus proyectos, y la clave foránea
 * compuesta (scene_id, project_id) impide colgar una necesidad de una escena de otro proyecto.
 */

const NecesidadFila = z.object({
  id: z.string(),
  scene_id: z.string(),
  category: z.enum(NEED_CATEGORIES),
  description: z.string(),
  origin: z.enum(["explicita", "sugerida"]),
  accepted: z.boolean(),
  status: z.enum(["pendiente", "conseguida"]),
  responsible_id: z.string().nullable(),
  source_quote: z.string().nullable(),
});

const COLUMNAS = "id, scene_id, category, description, origin, accepted, status, responsible_id, source_quote";

export class RepositorioNecesidadesSupabase implements NeedRepository, NeedAssigner {
  /** Por defecto, la sesión del usuario (RLS). La hoja pública pasa el cliente de servidor (ADR-022). */
  constructor(private readonly cliente: () => Promise<ClienteSupabase> = supabaseServidor) {}

  async list(projectId: string): Promise<StoredNeed[]> {
    if (!z.string().uuid().safeParse(projectId).success) return [];
    const supabase = await this.cliente();
    const { data, error } = await supabase
      .from("needs")
      .select(COLUMNAS)
      .eq("project_id", projectId)
      .order("created_at");
    if (error) throw new Error(`No se pudieron leer las necesidades: ${error.message}`);
    return z
      .array(NecesidadFila)
      .parse(data)
      .map((f) => ({
        id: f.id,
        sceneId: f.scene_id,
        category: f.category,
        description: f.description,
        origin: f.origin,
        accepted: f.accepted,
        status: f.status,
        ...(f.responsible_id ? { responsibleId: f.responsible_id } : {}),
        ...(f.source_quote ? { sourceQuote: f.source_quote } : {}),
      }));
  }

  async add(projectId: string, n: NewNeed): Promise<string> {
    const supabase = await this.cliente();
    const { data, error } = await supabase
      .from("needs")
      .insert({
        project_id: projectId,
        scene_id: n.sceneId,
        category: n.category,
        description: n.description,
        origin: n.origin,
        accepted: n.accepted ?? true,
        source_quote: n.sourceQuote ?? null,
      })
      .select("id")
      .single();
    if (error) throw new Error(`No se pudo guardar la necesidad: ${error.message}`);
    return z.string().uuid().parse(data.id);
  }

  async setStatus(projectId: string, needId: string, status: NeedStatus): Promise<boolean> {
    const supabase = await this.cliente();
    const { data, error } = await supabase
      .from("needs")
      .update({ status })
      .eq("project_id", projectId)
      .eq("id", needId)
      .select("id");
    if (error) throw new Error(`No se pudo cambiar la necesidad: ${error.message}`);
    return (data ?? []).length > 0;
  }

  async remove(projectId: string, needId: string): Promise<boolean> {
    const supabase = await this.cliente();
    const { data, error } = await supabase
      .from("needs")
      .delete()
      .eq("project_id", projectId)
      .eq("id", needId)
      .select("id");
    if (error) throw new Error(`No se pudo borrar la necesidad: ${error.message}`);
    return (data ?? []).length > 0;
  }

  /** Quién lleva la necesidad (RF-11). La clave foránea compuesta impide asignar a alguien de otro proyecto. */
  async setResponsible(projectId: string, needId: string, memberId: string | null): Promise<boolean> {
    const supabase = await this.cliente();
    const { data, error } = await supabase
      .from("needs")
      .update({ responsible_id: memberId })
      .eq("project_id", projectId)
      .eq("id", needId)
      .select("id");
    if (error) throw new Error(`No se pudo asignar la necesidad: ${error.message}`);
    return (data ?? []).length > 0;
  }
}
