import "server-only";
import { z } from "zod";
import type { PlanRepository, SavedDay } from "@/application/plan";
import { supabaseServidor, type ClienteSupabase } from "./servidor";

/**
 * Adaptador de PlanRepository sobre `shooting_days` y `day_scenes` (migración inicial). Va con la sesión
 * del usuario: la RLS deja tocar solo los planes de sus proyectos y las claves foráneas compuestas impiden
 * meter en una jornada una escena de otro proyecto. Una escena solo puede estar en una jornada (clave
 * primaria de `day_scenes`).
 */

const JornadaFila = z.object({
  id: z.string(),
  day_number: z.number(),
  light: z.enum(["DIA", "NOCHE"]),
  shoot_date: z.string().nullable(),
  call_time: z.string().nullable(),
  wrap_time: z.string().nullable(),
  day_scenes: z.array(z.object({ scene_id: z.string(), position: z.number() })),
});

/** Postgres devuelve las horas como HH:MM:SS. */
const hora = (t: string | null) => (t ? t.slice(0, 5) : undefined);

export class RepositorioPlanSupabase implements PlanRepository {
  /** Por defecto, la sesión del usuario (RLS). La hoja pública pasa el cliente de servidor (ADR-022). */
  constructor(private readonly cliente: () => Promise<ClienteSupabase> = supabaseServidor) {}

  async get(projectId: string): Promise<SavedDay[]> {
    if (!z.string().uuid().safeParse(projectId).success) return [];
    const supabase = await this.cliente();
    const { data, error } = await supabase
      .from("shooting_days")
      .select("id, day_number, light, shoot_date, call_time, wrap_time, day_scenes(scene_id, position)")
      .eq("project_id", projectId)
      .order("day_number");
    if (error) throw new Error(`No se pudo leer el plan: ${error.message}`);
    return z
      .array(JornadaFila)
      .parse(data)
      .map((f) => ({
        light: f.light,
        sceneIds: [...f.day_scenes].sort((a, b) => a.position - b.position).map((s) => s.scene_id),
        ...(f.shoot_date ? { date: f.shoot_date } : {}),
        ...(hora(f.call_time) ? { callTime: hora(f.call_time) } : {}),
        ...(hora(f.wrap_time) ? { wrapTime: hora(f.wrap_time) } : {}),
      }));
  }

  /**
   * Borra el plan anterior (sus escenas se van en cascada) y escribe el nuevo. No es una transacción: si
   * falla a medias, el proyecto se queda sin plan guardado y vuelve a enseñar la propuesta (ADR-020).
   */
  async replace(projectId: string, days: SavedDay[]): Promise<void> {
    const supabase = await this.cliente();
    const borrado = await supabase.from("shooting_days").delete().eq("project_id", projectId);
    if (borrado.error) throw new Error(`No se pudo guardar el plan: ${borrado.error.message}`);

    const { data, error } = await supabase
      .from("shooting_days")
      .insert(
        days.map((d, i) => ({
          project_id: projectId,
          day_number: i + 1,
          light: d.light,
          shoot_date: d.date ?? null,
          call_time: d.callTime ?? null,
          wrap_time: d.wrapTime ?? null,
        })),
      )
      .select("id, day_number");
    if (error) throw new Error(`No se pudo guardar el plan: ${error.message}`);

    const ids = new Map(z.array(z.object({ id: z.string(), day_number: z.number() })).parse(data).map((f) => [f.day_number, f.id]));
    const escenas = days.flatMap((d, i) =>
      d.sceneIds.map((sceneId, j) => ({
        project_id: projectId,
        shooting_day_id: ids.get(i + 1)!,
        scene_id: sceneId,
        position: j + 1,
      })),
    );
    if (escenas.length === 0) return;
    const insertado = await supabase.from("day_scenes").insert(escenas);
    if (insertado.error) throw new Error(`No se pudo guardar el plan: ${insertado.error.message}`);
  }
}
