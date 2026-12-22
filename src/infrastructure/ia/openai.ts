import "server-only";
import { z } from "zod";
import { ExtractionResponse, type ExtractionScene, type NeedExtractor } from "@/application/extraer-necesidades";
import { mensajeGuion, SYSTEM_PROMPT } from "./prompt";

/** El esquema de la aplicación en JSON Schema, como lo pide la salida estructurada estricta de OpenAI. */
const ESQUEMA: Record<string, unknown> = { ...z.toJSONSchema(ExtractionResponse, { io: "output" }) };
delete ESQUEMA.$schema;

/**
 * Adaptador de OpenAI para el puerto NeedExtractor (ADR-005, ADR-018). Solo en servidor: la clave nunca
 * llega al navegador. Pide salida estructurada estricta con el esquema de la aplicación y aun así el caso
 * de uso la vuelve a validar: aquí no se confía en nada de lo que devuelve. Sin herramientas.
 */
export class ExtractorOpenAI implements NeedExtractor {
  constructor(
    private readonly clave: string,
    private readonly modelo = "gpt-5.5",
    private readonly pedir: typeof fetch = fetch,
  ) {}

  async extract(escenas: ExtractionScene[]): Promise<unknown> {
    const respuesta = await this.pedir("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${this.clave}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: this.modelo,
        max_completion_tokens: 16000,
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          { role: "user", content: mensajeGuion(escenas) },
        ],
        response_format: {
          type: "json_schema",
          json_schema: { name: "desglose", strict: true, schema: ESQUEMA },
        },
      }),
    });

    const cuerpo = (await respuesta.json()) as {
      choices?: { finish_reason?: string; message?: { content?: string | null; refusal?: string | null } }[];
      error?: { message?: string };
    };
    if (!respuesta.ok) throw new Error(`OpenAI ha fallado: ${cuerpo.error?.message ?? respuesta.status}`);
    const opcion = cuerpo.choices?.[0];
    if (opcion?.message?.refusal) throw new Error("OpenAI se ha negado a leer el guion");
    if (opcion?.finish_reason === "length") throw new Error("La respuesta de OpenAI ha quedado cortada");
    if (!opcion?.message?.content) throw new Error("OpenAI no ha devuelto el desglose");
    try {
      return JSON.parse(opcion.message.content);
    } catch {
      throw new Error("OpenAI no ha devuelto el desglose con la forma pedida");
    }
  }
}
