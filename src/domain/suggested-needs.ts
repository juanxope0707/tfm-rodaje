import type { IntExt, ScriptElement, TimeOfDay } from "./script";

/**
 * Necesidades sugeridas por reglas (RF-04): lo que el guion no dice pero el rodaje exige. Funciones
 * puras (ADR-002, ADR-017): con el mismo guion salen siempre las mismas sugerencias y se recalculan
 * gratis. Solo son sugerencias: el organizador las acepta o las descarta.
 *
 * Se lee solo la acción, que es lo que se ve y se rueda. Lo que se dice en un diálogo ("con esta mar no
 * sale nadie") no pide nada al rodaje.
 */

export type SuggestionRule = "exterior-noche" | "coche-en-marcha" | "menores" | "animales" | "agua" | "lluvia";

/** Las categorías de necesidad que usan las reglas (un subconjunto de las de RF-03). */
export type SuggestionCategory = "iluminacion" | "equipo" | "animales" | "efectos";

export interface SuggestionScene {
  id: string;
  intExt: IntExt;
  timeOfDay: TimeOfDay;
  elements: readonly ScriptElement[];
}

export interface SuggestedNeed {
  rule: SuggestionRule;
  sceneId: string;
  category: SuggestionCategory;
  description: string;
  /** Por qué se sugiere, para que el organizador decida. */
  reason: string;
  /** Frase del guion de la que sale, si la regla sale del texto y no del encabezado. */
  quote?: string;
}

/** Máximo de la columna `source_quote`. */
const MAX_QUOTE = 500;

/** Alguna de las palabras, entera (no dentro de otra) y sin distinguir mayúsculas. */
function words(...alternatives: string[]): RegExp {
  return new RegExp(`(?<![\\p{L}\\d])(?:${alternatives.join("|")})(?![\\p{L}\\d])`, "iu");
}

const VEHICLE = words("coches?", "furgonetas?", "taxis?", "cami[oó]n", "camionetas?", "autob[uú]s", "motos?", "veh[ií]culos?", "volante");
const DRIVING = words(
  "conduc(?:e|en|ir|iendo)",
  "arranc(?:a|an)",
  "aceler(?:a|an)",
  "fren(?:a|an)",
  "en marcha",
  "circul(?:a|an)",
);
const MINOR_WORDS = words("ni[ñn][oa]s?", "bebés?", "chaval(?:a|es)?", "adolescentes?", "menor(?:es)? de edad");
/** "NOA (9)" en la presentación del personaje o "de 12 años". */
const AGE = /\((\d{1,2})\)|(?<!\d)(\d{1,2}) años/giu;
const ANIMAL = words(
  "perr(?:o|a|os|as)",
  "gat(?:o|a|os|as)",
  "caballos?",
  "yeguas?",
  "vacas?",
  "ovejas?",
  "cabras?",
  "gallinas?",
  "p[aá]jaros?",
  "loros?",
  "conejos?",
  "cerdos?",
  "burros?",
  "patos?",
  "palomas?",
  "serpientes?",
  "animal(?:es)?",
);
const WATER = words(
  "mar",
  "r[ií]os?",
  "lagos?",
  "piscinas?",
  "embalses?",
  "olas?",
  "nad(?:an|ar|ando)",
  "buce(?:a|an|ar|ando)",
  "se ba[ñn]an?",
);
const RAIN = words("lluvia", "llueve", "llover", "lloviendo", "llov[ií]a", "chaparr[oó]n", "aguacero", "tormenta");

function hasMinor(sentence: string): boolean {
  if (MINOR_WORDS.test(sentence)) return true;
  return [...sentence.matchAll(AGE)].some((m) => Number(m[1] ?? m[2]) < 18);
}

interface Rule {
  rule: SuggestionRule;
  category: SuggestionCategory;
  description: string;
  reason: string;
  /** Condición de la escena entera (encabezado o todo el texto). */
  scene?: (s: SuggestionScene, text: string) => boolean;
  /** Frase que la dispara; la primera que la cumple es la cita. */
  sentence?: (sentence: string) => boolean;
}

const RULES: readonly Rule[] = [
  {
    rule: "exterior-noche",
    category: "iluminacion",
    description: "Focos y grupo electrógeno",
    reason: "Exterior de noche: hay que iluminar y llevar corriente.",
    scene: (s) => s.intExt !== "INT" && s.timeOfDay === "NOCHE",
  },
  {
    rule: "coche-en-marcha",
    category: "equipo",
    description: "Soporte de cámara para coche o rodaje remolcado",
    reason: "Un coche en marcha: la cámara va sujeta al coche o el coche va remolcado.",
    scene: (_, text) => VEHICLE.test(text),
    sentence: (f) => DRIVING.test(f),
  },
  {
    rule: "menores",
    category: "equipo",
    description: "Tutor del menor en el set y autorización de su familia",
    reason: "Sale un menor: necesita un adulto responsable en el set y permiso por escrito.",
    sentence: hasMinor,
  },
  {
    rule: "animales",
    category: "animales",
    description: "Adiestrador o cuidador del animal",
    reason: "Sale un animal: alguien tiene que cuidarlo y dirigirlo en el set.",
    sentence: (f) => ANIMAL.test(f),
  },
  {
    rule: "agua",
    category: "equipo",
    description: "Carcasa estanca para la cámara y socorrista",
    reason: "Se rueda en el agua o junto a ella: hay que proteger la cámara y a las personas.",
    // En un interior el agua solo se ve por la ventana
    scene: (s) => s.intExt !== "INT",
    sentence: (f) => WATER.test(f),
  },
  {
    rule: "lluvia",
    category: "efectos",
    description: "Lluvia artificial y protección del equipo",
    reason: "El guion pide lluvia: no se puede esperar a que llueva el día del rodaje.",
    sentence: (f) => RAIN.test(f),
  },
];

/** Frases de la acción de la escena, enteras, para poder citarlas. */
function sentencesOf(elements: readonly ScriptElement[]): string[] {
  return elements
    .filter((e) => e.kind === "action")
    // Un PDF corta las líneas por el ancho de la página, no al acabar la frase
    .map((e) => e.text.replace(/\s+/g, " "))
    .flatMap((text) => text.split(/(?<=[.!?…])\s/))
    .map((f) => f.trim())
    .filter(Boolean);
}

const quoteOf = (sentence: string) =>
  sentence.length > MAX_QUOTE ? `${sentence.slice(0, MAX_QUOTE - 1)}…` : sentence;

/** Las sugerencias de cada escena: una por regla como mucho, en el orden de las escenas y de las reglas. */
export function suggestNeeds(scenes: readonly SuggestionScene[]): SuggestedNeed[] {
  return scenes.flatMap((s) => {
    const sentences = sentencesOf(s.elements);
    const text = sentences.join(" ");
    return RULES.flatMap(({ scene, sentence, ...r }) => {
      if (scene && !scene(s, text)) return [];
      const base = { rule: r.rule, sceneId: s.id, category: r.category, description: r.description, reason: r.reason };
      if (!sentence) return [base];
      const match = sentences.find(sentence);
      return match ? [{ ...base, quote: quoteOf(match) }] : [];
    });
  });
}

const keyOf = (sceneId: string, description: string) => `${sceneId}|${description.trim().toLocaleLowerCase("es")}`;

/**
 * Las sugerencias sobre las que el organizador aún no ha decidido: las que no tienen ya en su escena una
 * necesidad con el mismo texto, aceptada, descartada o puesta a mano.
 */
export function pendingSuggestions(
  suggestions: readonly SuggestedNeed[],
  stored: readonly { sceneId: string; description: string }[],
): SuggestedNeed[] {
  const decided = new Set(stored.map((n) => keyOf(n.sceneId, n.description)));
  return suggestions.filter((s) => !decided.has(keyOf(s.sceneId, s.description)));
}
