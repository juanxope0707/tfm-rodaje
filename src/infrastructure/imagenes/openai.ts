import type { GeneradorImagenes, PeticionImagen, ResultadoImagen } from "@/application/storyboard";

/**
 * Adaptador de OpenAI para el puerto de imágenes (ADR-005). Sin referencias usa `images/generations`;
 * con referencias (las fichas de los personajes) usa `images/edits`, que las acepta como entrada.
 * Solo en servidor o en scripts: la clave nunca llega al navegador.
 */
export class GeneradorOpenAI implements GeneradorImagenes {
  readonly nombre = "OpenAI";

  constructor(
    private readonly clave: string,
    private readonly modelo = "gpt-image-1",
    private readonly pedir: typeof fetch = fetch,
  ) {}

  async generar(peticion: PeticionImagen): Promise<ResultadoImagen> {
    const size = peticion.formato === "3:2" ? "1536x1024" : "1024x1024";
    const cabeceras = { Authorization: `Bearer ${this.clave}` };
    let respuesta: Response;

    if (peticion.referencias.length) {
      const form = new FormData();
      form.set("model", this.modelo);
      form.set("prompt", peticion.prompt);
      form.set("size", size);
      form.set("quality", "medium");
      peticion.referencias.forEach((ref, i) => {
        form.append("image[]", new Blob([ref as BlobPart], { type: "image/png" }), `referencia-${i + 1}.png`);
      });
      respuesta = await this.pedir("https://api.openai.com/v1/images/edits", { method: "POST", headers: cabeceras, body: form });
    } else {
      respuesta = await this.pedir("https://api.openai.com/v1/images/generations", {
        method: "POST",
        headers: { ...cabeceras, "Content-Type": "application/json" },
        body: JSON.stringify({ model: this.modelo, prompt: peticion.prompt, size, quality: "medium", n: 1 }),
      });
    }

    const cuerpo = (await respuesta.json()) as {
      data?: { b64_json?: string }[];
      error?: { message?: string; code?: string };
    };
    if (!respuesta.ok) {
      const motivo = cuerpo.error?.message ?? `error ${respuesta.status}`;
      return { ok: false, motivo: cuerpo.error?.code === "moderation_blocked" ? `OpenAI la ha rechazado: ${motivo}` : motivo };
    }
    const b64 = cuerpo.data?.[0]?.b64_json;
    if (!b64) return { ok: false, motivo: "OpenAI no ha devuelto ninguna imagen" };
    return { ok: true, imagen: Uint8Array.from(Buffer.from(b64, "base64")), tipo: "image/png" };
  }
}
