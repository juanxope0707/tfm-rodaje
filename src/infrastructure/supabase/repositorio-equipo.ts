import "server-only";
import { z } from "zod";
import type { CrewMember, CrewRepository, NewCrewMember } from "@/application/hojas";
import { supabaseServidor, type ClienteSupabase } from "./servidor";

/**
 * Adaptador de CrewRepository sobre `crew_members` (migración inicial). El personaje se guarda como
 * referencia a `characters`, que se rellenó al crear el proyecto con los personajes del guion.
 */

const MiembroFila = z.object({
  id: z.string(),
  name: z.string(),
  role: z.string(),
  characters: z.object({ name: z.string() }).nullable(),
});

export class RepositorioEquipoSupabase implements CrewRepository {
  /** Por defecto, la sesión del usuario (RLS). La hoja pública pasa el cliente de servidor (ADR-022). */
  constructor(private readonly cliente: () => Promise<ClienteSupabase> = supabaseServidor) {}

  async list(projectId: string): Promise<CrewMember[]> {
    if (!z.string().uuid().safeParse(projectId).success) return [];
    const supabase = await this.cliente();
    const { data, error } = await supabase
      .from("crew_members")
      .select("id, name, role, characters(name)")
      .eq("project_id", projectId)
      .order("created_at");
    if (error) throw new Error(`No se pudo leer el equipo: ${error.message}`);
    return z
      .array(MiembroFila)
      .parse(data)
      .map((f) => ({ id: f.id, name: f.name, role: f.role, ...(f.characters ? { character: f.characters.name } : {}) }));
  }

  async add(projectId: string, m: NewCrewMember): Promise<string> {
    const supabase = await this.cliente();
    let characterId: string | null = null;
    if (m.character) {
      const personaje = await supabase
        .from("characters")
        .select("id")
        .eq("project_id", projectId)
        .eq("name", m.character)
        .maybeSingle();
      if (personaje.error) throw new Error(`No se pudo leer el personaje: ${personaje.error.message}`);
      characterId = personaje.data ? z.string().parse(personaje.data.id) : null;
    }
    const { data, error } = await supabase
      .from("crew_members")
      .insert({ project_id: projectId, name: m.name, role: m.role, character_id: characterId })
      .select("id")
      .single();
    if (error) throw new Error(`No se pudo guardar la persona: ${error.message}`);
    return z.string().uuid().parse(data.id);
  }

  async remove(projectId: string, memberId: string): Promise<boolean> {
    const supabase = await this.cliente();
    const { data, error } = await supabase
      .from("crew_members")
      .delete()
      .eq("project_id", projectId)
      .eq("id", memberId)
      .select("id");
    if (error) throw new Error(`No se pudo quitar a la persona: ${error.message}`);
    return (data ?? []).length > 0;
  }
}
