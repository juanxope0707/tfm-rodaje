import type { GeneradorImagenes, PeticionImagen, ResultadoImagen } from "@/application/storyboard";

/**
 * Adaptador de Gemini para el puerto de imágenes (ADR-005). Las referencias van en la misma petición,
 * como imágenes en línea junto al texto. Solo en servidor o en scripts.
 */
export class GeneradorGemini implements GeneradorImagenes {
  readonly nombre = "Gemini";

  constructor(
    private readonly clave: string,
    private readonly modelo = "gemini-2.5-flash-image",
    private readonly pedir: typeof fetch = fetch,
  ) {}

  async generar(peticion: PeticionImagen): Promise<ResultadoImagen> {
    const partes = [
      { text: peticion.prompt },
      ...peticion.referencias.map((ref) => ({
        inline_data: { mime_type: "image/png", data: Buffer.from(ref).toString("base64") },
      })),
    ];
    const respuesta = await this.pedir(
      `https://generativelanguage.googleapis.com/v1beta/models/${this.modelo}:generateContent`,
      {
        method: "POST",
        headers: { "x-goog-api-key": this.clave, "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: partes }],
          generationConfig: { responseModalities: ["IMAGE"], imageConfig: { aspectRatio: peticion.formato } },
        }),
      },
    );

    const cuerpo = (await respuesta.json()) as {
      error?: { message?: string };
      promptFeedback?: { blockReason?: string };
      candidates?: { finishReason?: string; content?: { parts?: { inlineData?: { mimeType?: string; data?: string } }[] } }[];
    };
    if (!respuesta.ok) return { ok: false, motivo: cuerpo.error?.message ?? `error ${respuesta.status}` };
    if (cuerpo.promptFeedback?.blockReason) {
      return { ok: false, motivo: `Gemini la ha rechazado: ${cuerpo.promptFeedback.blockReason}` };
    }
    const candidato = cuerpo.candidates?.[0];
    const imagen = candidato?.content?.parts?.find((p) => p.inlineData?.data)?.inlineData;
    if (!imagen?.data) {
      const razon = candidato?.finishReason;
      return { ok: false, motivo: razon ? `Gemini la ha rechazado: ${razon}` : "Gemini no ha devuelto ninguna imagen" };
    }
    return { ok: true, imagen: Uint8Array.from(Buffer.from(imagen.data, "base64")), tipo: imagen.mimeType ?? "image/png" };
  }
}
