import { describe, expect, it } from "vitest";
import type { IntExt, ScriptElement, TimeOfDay } from "./script";
import { pendingSuggestions, suggestNeeds, type SuggestionScene } from "./suggested-needs";

function escena(
  id: string,
  intExt: IntExt,
  timeOfDay: TimeOfDay,
  ...acciones: string[]
): SuggestionScene {
  const elements: ScriptElement[] = acciones.map((text) => ({ kind: "action", text }));
  return { id, intExt, timeOfDay, elements };
}

const reglasDe = (s: SuggestionScene) => suggestNeeds([s]).map((n) => n.rule);

describe("suggestNeeds (RF-04: lo que el guion no dice pero el rodaje exige)", () => {
  it("una escena exterior de noche pide focos y grupo electrógeno", () => {
    const [n] = suggestNeeds([escena("e1", "EXT", "NOCHE", "La calle está vacía.")]);
    expect(n).toEqual({
      rule: "exterior-noche",
      sceneId: "e1",
      category: "iluminacion",
      description: "Focos y grupo electrógeno",
      reason: "Exterior de noche: hay que iluminar y llevar corriente.",
    });
  });

  it("también vale INT/EXT de noche, pero no un interior de noche ni un exterior de día", () => {
    expect(reglasDe(escena("e1", "INT/EXT", "NOCHE"))).toEqual(["exterior-noche"]);
    expect(reglasDe(escena("e1", "INT", "NOCHE"))).toEqual([]);
    expect(reglasDe(escena("e1", "EXT", "DIA"))).toEqual([]);
    expect(reglasDe(escena("e1", "EXT", "SIN_DEFINIR"))).toEqual([]);
  });

  it("cita la frase entera aunque el PDF la parta en varias líneas", () => {
    const [n] = suggestNeeds([
      escena("e9", "EXT", "DIA", "Una furgoneta azul, comida por el\nsol, circula entre campos\nde trigo. Nadie más."),
    ]);
    expect(n).toMatchObject({
      rule: "coche-en-marcha",
      quote: "Una furgoneta azul, comida por el sol, circula entre campos de trigo.",
    });
  });

  it("un coche en marcha pide soporte de cámara o rodaje remolcado, con la frase de la que sale", () => {
    const [n] = suggestNeeds([
      escena("e2", "INT", "DIA", "Amanece.\nMarta conduce el coche por la autovía. Pablo duerme."),
    ]);
    expect(n).toMatchObject({
      rule: "coche-en-marcha",
      category: "equipo",
      description: "Soporte de cámara para coche o rodaje remolcado",
      quote: "Marta conduce el coche por la autovía.",
    });
  });

  it("un coche parado no pide soporte", () => {
    expect(reglasDe(escena("e2", "INT", "DIA", "El coche está aparcado frente a la casa."))).toEqual([]);
  });

  it("el coche y la marcha pueden ir en frases distintas de la escena", () => {
    const [n] = suggestNeeds([escena("e2", "INT", "DIA", "Dentro de la furgoneta.", "Raúl arranca y acelera.")]);
    expect(n.rule).toBe("coche-en-marcha");
    expect(n.quote).toBe("Raúl arranca y acelera.");
  });

  it("un menor pide tutor en el set y autorización", () => {
    const [n] = suggestNeeds([escena("e3", "INT", "DIA", "NOA (9) juega en el suelo.")]);
    expect(n).toMatchObject({ rule: "menores", category: "equipo", quote: "NOA (9) juega en el suelo." });
    expect(reglasDe(escena("e3", "INT", "DIA", "Una niña cruza la plaza."))).toEqual(["menores"]);
    expect(reglasDe(escena("e3", "INT", "DIA", "Diego, de 12 años, mira el mar."))).toContain("menores");
    expect(reglasDe(escena("e3", "INT", "DIA", "Rosa (70) teje."))).toEqual([]);
    expect(reglasDe(escena("e3", "INT", "DIA", "Una mujer de 45 años espera."))).toEqual([]);
  });

  it("un animal pide adiestrador o cuidador", () => {
    const [n] = suggestNeeds([escena("e4", "EXT", "DIA", "Faro, el perro, ladra a las gaviotas.")]);
    expect(n).toMatchObject({ rule: "animales", category: "animales", quote: "Faro, el perro, ladra a las gaviotas." });
    expect(reglasDe(escena("e4", "INT", "DIA", "Un gato duerme en la silla."))).toEqual(["animales"]);
  });

  it("el agua pide carcasa estanca y socorrista", () => {
    const [n] = suggestNeeds([escena("e5", "EXT", "DIA", "Noa se mete en el mar hasta la cintura.")]);
    expect(n).toMatchObject({ rule: "agua", category: "equipo", description: "Carcasa estanca para la cámara y socorrista" });
    expect(reglasDe(escena("e5", "INT/EXT", "DIA", "Nadan en la piscina."))).toEqual(["agua"]);
    expect(reglasDe(escena("e5", "INT", "DIA", "Bebe un vaso de agua."))).toEqual([]);
    // En un interior el mar solo se ve por la ventana
    expect(reglasDe(escena("e5", "INT", "DIA", "Por la ventana se ve el mar."))).toEqual([]);
  });

  it("la lluvia pide lluvia artificial", () => {
    const [n] = suggestNeeds([escena("e6", "EXT", "DIA", "Empieza a llover con fuerza.")]);
    expect(n).toMatchObject({ rule: "lluvia", category: "efectos", quote: "Empieza a llover con fuerza." });
    expect(reglasDe(escena("e6", "EXT", "DIA", "LLUEVE. Los paraguas se cierran."))).toEqual(["lluvia"]);
  });

  it("no distingue mayúsculas ni tildes", () => {
    expect(reglasDe(escena("e7", "EXT", "DIA", "El PERRO ladra.", "Una NIÑA corre."))).toEqual(["menores", "animales"]);
  });

  it("solo lee la acción: lo que se dice en un diálogo no se rueda", () => {
    const s: SuggestionScene = {
      id: "e7",
      intExt: "EXT",
      timeOfDay: "DIA",
      elements: [
        { kind: "character", text: "ANA" },
        { kind: "dialogue", text: "¿Has visto al perro? Con esta mar no sale nadie." },
      ],
    };
    expect(reglasDe(s)).toEqual([]);
  });

  it("no confunde palabras que contienen otras (marcha no es mar, perrona no es perro)", () => {
    expect(reglasDe(escena("e8", "INT", "DIA", "Se pone en marcha la reunión. Qué perrona.", "Mareo."))).toEqual([]);
  });

  it("da una sugerencia por regla y escena, en el orden de las escenas y de las reglas", () => {
    const r = suggestNeeds([
      escena("e1", "EXT", "NOCHE", "Llueve. Un perro corre. Otro perro ladra."),
      escena("e2", "INT", "DIA", "Nada."),
      escena("e3", "EXT", "DIA", "Un niño en la orilla del mar."),
    ]);
    expect(r.map((n) => `${n.sceneId}:${n.rule}`)).toEqual([
      "e1:exterior-noche",
      "e1:animales",
      "e1:lluvia",
      "e3:menores",
      "e3:agua",
    ]);
  });

  it("recorta una frase muy larga para la cita", () => {
    const larga = `Un perro ${"muy ".repeat(200)}grande.`;
    const [n] = suggestNeeds([escena("e9", "INT", "DIA", larga)]);
    expect(n.quote?.length).toBe(500);
    expect(n.quote?.endsWith("…")).toBe(true);
  });
});

describe("pendingSuggestions (lo que el organizador aún no ha aceptado ni descartado)", () => {
  const sugeridas = suggestNeeds([
    escena("e1", "EXT", "NOCHE", "Un perro ladra."),
    escena("e2", "EXT", "NOCHE"),
  ]);

  it("quita las que ya tienen una necesidad igual en la misma escena, aceptada o descartada", () => {
    const guardadas = [
      { sceneId: "e1", description: "focos y grupo electrógeno " },
      { sceneId: "e2", description: "Adiestrador o cuidador del animal" },
    ];
    expect(pendingSuggestions(sugeridas, guardadas).map((n) => `${n.sceneId}:${n.rule}`)).toEqual([
      "e1:animales",
      "e2:exterior-noche",
    ]);
  });

  it("sin nada guardado, todas siguen pendientes", () => {
    expect(pendingSuggestions(sugeridas, [])).toEqual(sugeridas);
  });
});
