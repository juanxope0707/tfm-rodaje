import "server-only";
import type { AiQuota } from "@/application/extraer-necesidades";
import { supabaseServidor } from "./servidor";

/**
 * Cupo diario de IA por usuario (RNF-03) sobre la función `consume_quota` de la migración inicial: suma
 * uno de forma atómica y devuelve false si ya no queda. Va con la sesión del usuario; la tabla de
 * contadores no se puede tocar directamente.
 */
export class CupoIASupabase implements AiQuota {
  constructor(private readonly limiteDiario: number) {}

  async consume(kind: "guion"): Promise<boolean> {
    const supabase = await supabaseServidor();
    const { data, error } = await supabase.rpc("consume_quota", { p_kind: kind, p_daily_limit: this.limiteDiario });
    if (error) throw new Error(`No se pudo comprobar el cupo de IA: ${error.message}`);
    return data === true;
  }
}
