import { describe, expect, it, vi } from "vitest";
import type { PeticionImagen } from "@/application/storyboard";
import { GeneradorGemini } from "./gemini";
import { GeneradorOpenAI } from "./openai";

const B64 = Buffer.from([137, 80, 78, 71]).toString("base64");
const SIN_REF: PeticionImagen = { prompt: "boceto", referencias: [], formato: "3:2" };
const CON_REF: PeticionImagen = { prompt: "boceto", referencias: [new Uint8Array([1, 2])], formato: "1:1" };

function respuesta(cuerpo: unknown, status = 200) {
  return vi.fn(async () => new Response(JSON.stringify(cuerpo), { status }));
}

describe("GeneradorOpenAI", () => {
  it("sin referencias usa generations con el tamaño apaisado", async () => {
    const pedir = respuesta({ data: [{ b64_json: B64 }] });
    const resultado = await new GeneradorOpenAI("k", "gpt-image-2", pedir).generar(SIN_REF);
    expect(resultado).toEqual({ ok: true, imagen: new Uint8Array([137, 80, 78, 71]), tipo: "image/png" });
    const [url, init] = pedir.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://api.openai.com/v1/images/generations");
    expect(JSON.parse(init.body as string)).toMatchObject({ model: "gpt-image-2", size: "1536x1024" });
  });

  it("con referencias usa edits y las manda como imágenes", async () => {
    const pedir = respuesta({ data: [{ b64_json: B64 }] });
    await new GeneradorOpenAI("k", "gpt-image-2", pedir).generar(CON_REF);
    const [url, init] = pedir.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://api.openai.com/v1/images/edits");
    const form = init.body as FormData;
    expect(form.getAll("image[]")).toHaveLength(1);
    expect(form.get("size")).toBe("1024x1024");
  });

  it("explica un rechazo de moderación", async () => {
    const pedir = respuesta({ error: { message: "violencia", code: "moderation_blocked" } }, 400);
    expect(await new GeneradorOpenAI("k", "m", pedir).generar(SIN_REF)).toEqual({
      ok: false,
      motivo: "OpenAI la ha rechazado: violencia",
    });
  });

  it("devuelve el mensaje de otros errores, o el código si no hay", async () => {
    expect(await new GeneradorOpenAI("k", "m", respuesta({ error: { message: "clave mala" } }, 401)).generar(SIN_REF)).toEqual({
      ok: false,
      motivo: "clave mala",
    });
    expect(await new GeneradorOpenAI("k", "m", respuesta({}, 500)).generar(SIN_REF)).toEqual({ ok: false, motivo: "error 500" });
  });

  it("avisa si no llega imagen", async () => {
    expect(await new GeneradorOpenAI("k", "m", respuesta({ data: [] })).generar(SIN_REF)).toEqual({
      ok: false,
      motivo: "OpenAI no ha devuelto ninguna imagen",
    });
  });
});

describe("GeneradorGemini", () => {
  it("manda el texto y las referencias en línea, y devuelve la imagen", async () => {
    const pedir = respuesta({ candidates: [{ content: { parts: [{ inlineData: { mimeType: "image/png", data: B64 } }] } }] });
    const resultado = await new GeneradorGemini("k", "gemini-x", pedir).generar(CON_REF);
    expect(resultado).toMatchObject({ ok: true, tipo: "image/png" });
    const [url, init] = pedir.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toContain("/models/gemini-x:generateContent");
    const cuerpo = JSON.parse(init.body as string);
    expect(cuerpo.contents[0].parts).toHaveLength(2);
    expect(cuerpo.generationConfig.imageConfig.aspectRatio).toBe("1:1");
  });

  it("explica un bloqueo del texto o del resultado", async () => {
    expect(await new GeneradorGemini("k", "m", respuesta({ promptFeedback: { blockReason: "SAFETY" } })).generar(SIN_REF)).toEqual({
      ok: false,
      motivo: "Gemini la ha rechazado: SAFETY",
    });
    expect(
      await new GeneradorGemini("k", "m", respuesta({ candidates: [{ finishReason: "IMAGE_SAFETY", content: { parts: [] } }] })).generar(SIN_REF),
    ).toEqual({ ok: false, motivo: "Gemini la ha rechazado: IMAGE_SAFETY" });
  });

  it("avisa si no llega imagen y devuelve los errores de la API", async () => {
    expect(await new GeneradorGemini("k", "m", respuesta({ candidates: [] })).generar(SIN_REF)).toEqual({
      ok: false,
      motivo: "Gemini no ha devuelto ninguna imagen",
    });
    expect(await new GeneradorGemini("k", "m", respuesta({ error: { message: "cuota" } }, 429)).generar(SIN_REF)).toEqual({
      ok: false,
      motivo: "cuota",
    });
    expect(await new GeneradorGemini("k", "m", respuesta({}, 503)).generar(SIN_REF)).toEqual({ ok: false, motivo: "error 503" });
  });
});
