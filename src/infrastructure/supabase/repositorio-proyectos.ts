import "server-only";
import { z } from "zod";
import type {
  NewProjectData,
  ProjectRepository,
  ProjectSummary,
  StoredProject,
} from "@/application/proyectos";
import { supabaseServidor, type ClienteSupabase } from "./servidor";

/**
 * Adaptador de ProjectRepository sobre Supabase. Usa siempre la sesión del usuario: la RLS
 * (migración inicial) garantiza que solo ve y toca sus proyectos.
 */

// Lo que devuelve la base de datos se valida antes de usarlo
const ElementoFila = z.object({
  kind: z.enum(["action", "character", "parenthetical", "dialogue", "transition"]),
  text: z.string(),
});
const EscenaFila = z.object({
  id: z.string(),
  script_order: z.number(),
  scene_number: z.string().nullable(),
  heading: z.string(),
  int_ext: z.enum(["INT", "EXT", "INT/EXT"]),
  time_of_day: z.enum(["DIA", "NOCHE", "SIN_DEFINIR"]),
  eighths: z.number(),
  elements: z.array(ElementoFila),
  sets: z.object({ name: z.string(), places: z.object({ name: z.string() }).nullable() }),
});

export class RepositorioProyectosSupabase implements ProjectRepository {
  /** Por defecto, la sesión del usuario (RLS). La hoja pública pasa el cliente de servidor (ADR-022). */
  constructor(private readonly cliente: () => Promise<ClienteSupabase> = supabaseServidor) {}

  async create(d: NewProjectData): Promise<string> {
    const supabase = await this.cliente();
    const { data, error } = await supabase.rpc("create_project_with_breakdown", {
      p_title: d.title,
      p_file_name: d.fileName,
      p_source: d.source,
      p_title_page: d.titlePage,
      p_places: d.places,
      p_sets: d.sets,
      p_characters: d.characters,
      p_scenes: d.scenes.map((s) => ({
        order: s.order,
        number: s.number ?? null,
        heading: s.heading,
        int_ext: s.intExt,
        time_of_day: s.timeOfDay,
        set: s.set,
        eighths: s.eighths,
        elements: s.elements,
        characters: s.characters,
      })),
    });
    if (error) throw new Error(`No se pudo guardar el proyecto: ${error.message}`);
    return z.string().uuid().parse(data);
  }

  async list(): Promise<ProjectSummary[]> {
    const supabase = await this.cliente();
    const { data, error } = await supabase
      .from("projects")
      .select("id, title, updated_at, scenes(count)")
      .order("updated_at", { ascending: false });
    if (error) throw new Error(`No se pudieron leer los proyectos: ${error.message}`);
    return (data ?? []).map((p) => ({
      id: p.id as string,
      title: p.title as string,
      updatedAt: p.updated_at as string,
      sceneCount: (p.scenes as { count: number }[] | null)?.[0]?.count ?? 0,
    }));
  }

  async get(id: string): Promise<StoredProject | null> {
    if (!z.string().uuid().safeParse(id).success) return null;
    const supabase = await this.cliente();
    const { data: proyecto, error } = await supabase
      .from("projects")
      .select("id, title, eighths_per_day, max_locations_per_day, min_rest_hours, scripts(title_page)")
      .eq("id", id)
      .maybeSingle();
    if (error) throw new Error(`No se pudo leer el proyecto: ${error.message}`);
    if (!proyecto) return null;

    const { data: filas, error: errorEscenas } = await supabase
      .from("scenes")
      .select(
        "id, script_order, scene_number, heading, int_ext, time_of_day, eighths, elements, sets!inner(name, places(name))",
      )
      .eq("project_id", id)
      .order("script_order");
    if (errorEscenas) throw new Error(`No se pudieron leer las escenas: ${errorEscenas.message}`);

    // scripts es uno a uno (project_id único): PostgREST lo devuelve como objeto
    const Portada = z.object({ title_page: z.record(z.string(), z.string()) }).nullable();
    const portada = Portada.parse(proyecto.scripts ?? null)?.title_page ?? {};
    return {
      id: proyecto.id,
      title: proyecto.title,
      author: portada["autor"] ?? portada["author"],
      eighthsPerDay: proyecto.eighths_per_day,
      maxLocationsPerDay: proyecto.max_locations_per_day,
      minRestHours: proyecto.min_rest_hours,
      scenes: z.array(EscenaFila).parse(filas).map((f) => ({
        id: f.id,
        order: f.script_order,
        number: f.scene_number ?? undefined,
        heading: f.heading,
        intExt: f.int_ext,
        timeOfDay: f.time_of_day,
        eighths: f.eighths,
        setName: f.sets.name,
        placeName: f.sets.places?.name,
        elements: f.elements,
      })),
    };
  }
}
