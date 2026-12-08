/**
 * Storyboard (RF-14 a RF-16): de un plano escrito a una viñeta dibujada.
 *
 * El proveedor de imágenes queda detrás del puerto `GeneradorImagenes` (ADR-005): OpenAI o Gemini
 * se cambian sin tocar nada de aquí. Las fichas de los personajes viajan como imágenes de referencia
 * para que salgan iguales en todas las viñetas.
 */

export interface PeticionImagen {
  prompt: string;
  /** Imágenes de referencia (PNG o WebP), por ejemplo la ficha de cada personaje que sale en el plano. */
  referencias: Uint8Array[];
  formato: "3:2" | "1:1";
}

export type ResultadoImagen =
  | { ok: true; imagen: Uint8Array; tipo: string }
  | { ok: false; motivo: string };

export interface GeneradorImagenes {
  readonly nombre: string;
  generar(peticion: PeticionImagen): Promise<ResultadoImagen>;
}

export type TamanoPlano = "PG" | "PA" | "PM" | "PP" | "PD" | "CP";

export interface Personaje {
  nombre: string;
  descripcion: string;
}

export interface DatosVineta {
  /** Encabezado de la escena, por ejemplo "EXT. PUERTO DE ARNELA - DÍA". */
  encabezado: string;
  momento: string;
  tamano: TamanoPlano;
  descripcion: string;
  movimiento?: string;
  personajes: Personaje[];
}

const ESTILO =
  "Hand-drawn film storyboard frame. Graphite pencil on white paper, loose and confident lines, " +
  "grey tonal shading, no colour at all. Cinematic composition. No text, no captions, no labels, " +
  "no panel borders, no speech balloons.";

const TAMANOS: Record<TamanoPlano, string> = {
  PG: "Wide shot: the whole place is visible and the people are small in it.",
  PA: "Medium-long shot: people framed from the knees up.",
  PM: "Medium shot: people framed from the waist up.",
  PP: "Close-up: a face fills most of the frame.",
  PD: "Extreme close-up detail of an object or hands, filling the frame.",
  CP: "Over-the-shoulder shot: the back of one person's shoulder and head in the foreground, the other person facing the camera.",
};

const MOMENTOS: Record<string, string> = {
  NOCHE: "It is night: dark heavy pencil shading, only a few light sources.",
  ATARDECER: "Late afternoon light, long shadows.",
  AMANECER: "Dawn, low soft light.",
};

/** Texto para dibujar un plano. El plano viene del guion en castellano y se pasa tal cual. */
export function promptVineta(datos: DatosVineta): string {
  const lineas = [
    ESTILO,
    TAMANOS[datos.tamano],
    `Scene (Spanish screenplay heading): ${datos.encabezado}.`,
    `What we see (in Spanish): ${datos.descripcion}`,
  ];
  if (datos.movimiento) lineas.push(`Camera (in Spanish): ${datos.movimiento}.`);
  const momento = MOMENTOS[datos.momento];
  if (momento) lineas.push(momento);
  if (datos.personajes.length) {
    lineas.push(
      "Characters, drawn exactly like in the reference sheets (same face, age and hair; clothes as the action says):",
      ...datos.personajes.map((p) => `- ${p.nombre}: ${p.descripcion}`),
      "Place them only where the action puts them: if they travel in a vehicle or are inside a building, they are inside it, small or barely visible; do not add them standing in the frame.",
    );
  }
  return lineas.join("\n");
}

/** Ficha de un personaje: se dibuja una vez y se usa como referencia en todas sus viñetas. */
export function promptFichaPersonaje(personaje: Personaje): string {
  return [
    "Character reference sheet for a film storyboard. Graphite pencil on white paper, no colour.",
    "Front view full body and a close-up of the face, side by side, plain white background, no text.",
    `${personaje.nombre}: ${personaje.descripcion}`,
  ].join("\n");
}

/**
 * Pide la imagen y nunca lanza: si el proveedor falla o la rechaza, la viñeta queda con el motivo
 * para enseñarlo (RF-16), y el resto del storyboard sigue.
 */
export async function dibujar(generador: GeneradorImagenes, peticion: PeticionImagen): Promise<ResultadoImagen> {
  try {
    return await generador.generar(peticion);
  } catch (error) {
    const detalle = error instanceof Error ? error.message : String(error);
    return { ok: false, motivo: `${generador.nombre} no ha respondido: ${detalle}` };
  }
}
