import { describe, expect, it } from "vitest";
import {
  dibujar,
  promptFichaPersonaje,
  promptVineta,
  type DatosVineta,
  type GeneradorImagenes,
  type PeticionImagen,
} from "./storyboard";

const PLANO: DatosVineta = {
  encabezado: "EXT. ROCAS DE PUNTA NEGRA - DÍA",
  momento: "DÍA",
  tamano: "PG",
  descripcion: "Rosa baja por la pared de roca con la cuerda a la cintura.",
  personajes: [{ nombre: "ROSA", descripcion: "percebeira de 68 años, pelo blanco corto" }],
};

const PETICION: PeticionImagen = { prompt: "x", referencias: [], formato: "3:2" };

describe("promptVineta", () => {
  it("lleva el estilo a lápiz, el tamaño del plano, el decorado y lo que se ve", () => {
    const texto = promptVineta(PLANO);
    expect(texto).toContain("Graphite pencil");
    expect(texto).toContain("Wide shot");
    expect(texto).toContain("EXT. ROCAS DE PUNTA NEGRA - DÍA");
    expect(texto).toContain("Rosa baja por la pared de roca con la cuerda a la cintura.");
  });

  it("pide que los personajes salgan como en sus fichas", () => {
    expect(promptVineta(PLANO)).toContain("- ROSA: percebeira de 68 años, pelo blanco corto");
  });

  it("los personajes solo salen donde los pone la acción (dentro de un coche, fuera de cuadro)", () => {
    expect(promptVineta(PLANO)).toContain("Place them only where the action puts them");
  });

  it("sin personajes no habla de fichas", () => {
    expect(promptVineta({ ...PLANO, tamano: "PD", personajes: [] })).not.toContain("reference sheets");
  });

  it("añade el movimiento de cámara y la luz de noche", () => {
    const texto = promptVineta({ ...PLANO, movimiento: "Cámara en mano", momento: "NOCHE" });
    expect(texto).toContain("Camera (in Spanish): Cámara en mano.");
    expect(texto).toContain("It is night");
  });

  it("de día no añade nada sobre la luz", () => {
    expect(promptVineta(PLANO)).not.toMatch(/night|afternoon|Dawn/);
  });
});

describe("promptFichaPersonaje", () => {
  it("describe al personaje para una ficha de referencia", () => {
    const texto = promptFichaPersonaje({ nombre: "NOA", descripcion: "chica de 15 años" });
    expect(texto).toContain("Character reference sheet");
    expect(texto).toContain("NOA: chica de 15 años");
  });
});

describe("dibujar", () => {
  it("devuelve la imagen del proveedor", async () => {
    const imagen = new Uint8Array([1, 2, 3]);
    const generador: GeneradorImagenes = { nombre: "doble", generar: async () => ({ ok: true, imagen, tipo: "image/png" }) };
    expect(await dibujar(generador, PETICION)).toEqual({ ok: true, imagen, tipo: "image/png" });
  });

  it("deja pasar el rechazo con su motivo", async () => {
    const generador: GeneradorImagenes = { nombre: "doble", generar: async () => ({ ok: false, motivo: "Contenido bloqueado" }) };
    expect(await dibujar(generador, PETICION)).toEqual({ ok: false, motivo: "Contenido bloqueado" });
  });

  it("si el proveedor falla, no lanza: devuelve el motivo", async () => {
    const generador: GeneradorImagenes = {
      nombre: "OpenAI",
      generar: async () => {
        throw new Error("timeout");
      },
    };
    expect(await dibujar(generador, PETICION)).toEqual({ ok: false, motivo: "OpenAI no ha respondido: timeout" });
  });

  it("también con errores que no son Error", async () => {
    const generador: GeneradorImagenes = {
      nombre: "Gemini",
      generar: () => Promise.reject("sin red"),
    };
    expect(await dibujar(generador, PETICION)).toEqual({ ok: false, motivo: "Gemini no ha respondido: sin red" });
  });
});
