import { sceneEighths } from "@/domain/eighths";
import { normalizeCharacterName, parseFountain } from "@/domain/fountain";
import { suggestPlace } from "@/domain/heading";
import {
  estimateLocations,
  proposeSchedule,
  type LocationEstimate,
  type PlanOptions,
  type PlanScene,
  type ShootingDayProposal,
} from "@/domain/schedule";
import type { IntExt, ScriptElement, TimeOfDay } from "@/domain/script";

/**
 * Desglose básico de un guion sin IA (RF-01, RF-02, RF-05, RF-07). Une las funciones puras del
 * dominio en dos pasos:
 *  1. breakdownScript: del texto Fountain a escenas.
 *  2. buildAnalysis: de las escenas a personajes, sitios y plan.
 * La demo hace los dos (ADR-009). Un proyecto guardado lee sus escenas de la base de datos y
 * hace solo el segundo, así que se calcula igual que la demo.
 */

export interface SceneBreakdown {
  id: string;
  order: number;
  number?: string;
  heading: string;
  intExt: IntExt;
  setName: string;
  /** Sitio real: "CASA DE ANA - COCINA" → "CASA DE ANA". */
  place: string;
  timeOfDay: TimeOfDay;
  eighths: number;
  characters: string[];
  /** Primeras líneas de acción, para reconocer la escena de un vistazo. */
  synopsis: string;
}

export interface CharacterSummary {
  name: string;
  sceneIds: string[];
  eighths: number;
}

export interface PlaceSummary extends LocationEstimate {
  /** Localizaciones del guion que se ruedan en este sitio. */
  sets: string[];
}

export interface ScriptAnalysis {
  title: string;
  author?: string;
  totalEighths: number;
  scenes: SceneBreakdown[];
  characters: CharacterSummary[];
  places: PlaceSummary[];
  schedule: ShootingDayProposal[];
  options: Required<PlanOptions>;
}

/** Escena lista para guardar: lo que se ve más el texto completo. */
export interface ParsedScene extends SceneBreakdown {
  elements: ScriptElement[];
}

export interface ParsedScript {
  title?: string;
  author?: string;
  titlePage: Record<string, string>;
  scenes: ParsedScene[];
}

const SYNOPSIS_MAX = 140;

export function synopsisOf(elements: ScriptElement[]): string {
  const text = elements
    .filter((e) => e.kind === "action")
    .map((e) => e.text)
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();
  if (text.length <= SYNOPSIS_MAX) return text;
  // Corta en la última palabra entera que quepa con los puntos suspensivos
  const cut = text.slice(0, SYNOPSIS_MAX);
  const lastSpace = cut.lastIndexOf(" ");
  return `${cut.slice(0, lastSpace > 0 ? lastSpace : SYNOPSIS_MAX - 1).replace(/[\s.,;:]+$/, "")}…`;
}

/** Personajes que hablan, en orden de aparición y sin repetir, a partir del texto de la escena. */
export function speakersOf(elements: ScriptElement[]): string[] {
  const names = elements.filter((e) => e.kind === "character").map((e) => normalizeCharacterName(e.text));
  return [...new Set(names)];
}

export function breakdownScript(source: string): ParsedScript {
  const script = parseFountain(source);
  return {
    title: script.titlePage["título"] ?? script.titlePage["title"],
    author: script.titlePage["autor"] ?? script.titlePage["author"],
    titlePage: script.titlePage,
    scenes: script.scenes.map((scene) => ({
      id: `esc-${scene.order}`,
      order: scene.order,
      number: scene.number,
      heading: scene.heading,
      intExt: scene.intExt,
      setName: scene.setName,
      place: suggestPlace(scene.setName),
      timeOfDay: scene.timeOfDay,
      eighths: sceneEighths(scene),
      characters: scene.speakingCharacters,
      synopsis: synopsisOf(scene.elements),
      elements: scene.elements,
    })),
  };
}

export function buildAnalysis(
  meta: { title: string; author?: string },
  scenes: SceneBreakdown[],
  options: PlanOptions,
): ScriptAnalysis {
  const resolved: Required<PlanOptions> = {
    eighthsPerDay: options.eighthsPerDay,
    maxLocationsPerDay: options.maxLocationsPerDay ?? 2,
  };

  const planScenes: PlanScene[] = scenes.map((s) => ({
    id: s.id,
    order: s.order,
    setName: s.setName,
    placeId: s.place,
    timeOfDay: s.timeOfDay,
    eighths: s.eighths,
  }));

  const characters = new Map<string, CharacterSummary>();
  for (const scene of scenes) {
    for (const name of scene.characters) {
      const entry = characters.get(name) ?? { name, sceneIds: [], eighths: 0 };
      entry.sceneIds.push(scene.id);
      entry.eighths += scene.eighths;
      characters.set(name, entry);
    }
  }

  const places: PlaceSummary[] = estimateLocations(planScenes, resolved.eighthsPerDay).map(
    (estimate) => ({
      ...estimate,
      sets: [...new Set(scenes.filter((s) => s.place === estimate.location).map((s) => s.setName))],
    }),
  );

  return {
    title: meta.title,
    author: meta.author,
    totalEighths: scenes.reduce((sum, s) => sum + s.eighths, 0),
    // Lo que se manda al navegador, sin el texto completo de cada escena
    scenes: scenes.map((s) => ({
      id: s.id,
      order: s.order,
      number: s.number,
      heading: s.heading,
      intExt: s.intExt,
      setName: s.setName,
      place: s.place,
      timeOfDay: s.timeOfDay,
      eighths: s.eighths,
      characters: s.characters,
      synopsis: s.synopsis,
    })),
    characters: [...characters.values()].sort(
      (a, b) => b.sceneIds.length - a.sceneIds.length || a.name.localeCompare(b.name, "es"),
    ),
    places,
    schedule: proposeSchedule(planScenes, resolved),
    options: resolved,
  };
}

export function analyzeScript(source: string, options: PlanOptions): ScriptAnalysis {
  const parsed = breakdownScript(source);
  return buildAnalysis({ title: parsed.title ?? "Sin título", author: parsed.author }, parsed.scenes, options);
}
