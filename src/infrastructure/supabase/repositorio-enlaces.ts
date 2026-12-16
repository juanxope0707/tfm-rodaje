import "server-only";
import { z } from "zod";
import type { CallLink, CallLinkLookup, CallLinkRepository } from "@/application/hojas";
import { supabaseServidor, type ClienteSupabase } from "./servidor";

/**
 * Enlaces de hoja de rodaje sobre `call_links` (migración inicial, ADR-006). Solo se guarda el hash del
 * token. Con la sesión del usuario (RLS) se crean, se listan y se revocan; `find` lo usa la hoja pública
 * con el cliente de servidor y no devuelve más que el enlace (ADR-022).
 */

const EnlaceFila = z.object({
  id: z.string(),
  project_id: z.string(),
  crew_member_id: z.string(),
  expires_at: z.string(),
  revoked_at: z.string().nullable(),
});

const COLUMNAS = "id, project_id, crew_member_id, expires_at, revoked_at";

const aEnlace = (f: z.infer<typeof EnlaceFila>): CallLink & { projectId: string } => ({
  id: f.id,
  projectId: f.project_id,
  crewMemberId: f.crew_member_id,
  expiresAt: f.expires_at,
  ...(f.revoked_at ? { revokedAt: f.revoked_at } : {}),
});

export class RepositorioEnlacesSupabase implements CallLinkRepository, CallLinkLookup {
  constructor(private readonly cliente: () => Promise<ClienteSupabase> = supabaseServidor) {}

  async list(projectId: string): Promise<CallLink[]> {
    if (!z.string().uuid().safeParse(projectId).success) return [];
    const supabase = await this.cliente();
    const { data, error } = await supabase
      .from("call_links")
      .select(COLUMNAS)
      .eq("project_id", projectId)
      .order("created_at");
    if (error) throw new Error(`No se pudieron leer los enlaces: ${error.message}`);
    return z.array(EnlaceFila).parse(data).map(aEnlace);
  }

  async create(projectId: string, l: { crewMemberId: string; tokenHash: string; expiresAt: string }): Promise<string> {
    const supabase = await this.cliente();
    const { data, error } = await supabase
      .from("call_links")
      .insert({ project_id: projectId, crew_member_id: l.crewMemberId, token_hash: l.tokenHash, expires_at: l.expiresAt })
      .select("id")
      .single();
    if (error) throw new Error(`No se pudo crear el enlace: ${error.message}`);
    return z.string().uuid().parse(data.id);
  }

  async revoke(projectId: string, linkIds: readonly string[], at: string): Promise<number> {
    const supabase = await this.cliente();
    const { data, error } = await supabase
      .from("call_links")
      .update({ revoked_at: at })
      .eq("project_id", projectId)
      .in("id", [...linkIds])
      .is("revoked_at", null)
      .select("id");
    if (error) throw new Error(`No se pudo revocar el enlace: ${error.message}`);
    return (data ?? []).length;
  }

  async find(tokenHash: string): Promise<(CallLink & { projectId: string }) | null> {
    if (!/^[0-9a-f]{64}$/.test(tokenHash)) return null;
    const supabase = await this.cliente();
    const { data, error } = await supabase.from("call_links").select(COLUMNAS).eq("token_hash", tokenHash).maybeSingle();
    if (error) throw new Error(`No se pudo leer el enlace: ${error.message}`);
    return data ? aEnlace(EnlaceFila.parse(data)) : null;
  }
}
