/**
 * Hoja de rodaje por persona (RF-11, ADR-006, ADR-022). Funciones puras: con el plan guardado, las escenas
 * y las necesidades se recorta lo que le toca a cada persona, y se calcula cuándo caduca su enlace.
 */

export interface SheetLocation {
  name: string;
  address?: string;
  latitude?: number;
  longitude?: number;
}

export interface SheetScene {
  id: string;
  order: number;
  number?: string;
  heading: string;
  setName: string;
  eighths: number;
  /** Quién sale en la escena (nombres de personaje del guion). */
  characters: readonly string[];
  /** Sitio real donde se rueda, o el decorado si aún no tiene sitio. */
  location: SheetLocation;
}

export interface SheetDay {
  number: number;
  /** AAAA-MM-DD */
  date?: string;
  /** HH:MM */
  callTime?: string;
  wrapTime?: string;
  sceneIds: readonly string[];
}

export interface SheetNeed {
  id: string;
  sceneId: string;
  category: string;
  description: string;
  status: "pendiente" | "conseguida";
  responsibleId?: string;
}

export interface SheetPerson {
  id: string;
  name: string;
  role: string;
  /** Si es intérprete, el personaje que hace. */
  character?: string;
}

export interface PersonalSheetDay {
  number: number;
  date?: string;
  callTime?: string;
  wrapTime?: string;
  scenes: SheetScene[];
  locations: SheetLocation[];
  /** Lo que tiene asignado en las escenas de la jornada. */
  bring: SheetNeed[];
  /** Solo intérpretes: vestuario y maquillaje de sus escenas que lleva otra persona o nadie. */
  forScenes: SheetNeed[];
}

const ACTOR_CATEGORIES = new Set(["vestuario", "maquillaje"]);

/**
 * Un intérprete ve las jornadas en las que sale su personaje y solo sus escenas. El equipo técnico va a
 * todas las jornadas con escenas y las ve enteras.
 */
export function personalSheet(
  person: SheetPerson,
  days: readonly SheetDay[],
  scenes: readonly SheetScene[],
  needs: readonly SheetNeed[],
): PersonalSheetDay[] {
  const byId = new Map(scenes.map((s) => [s.id, s]));
  const appears = (s: SheetScene) => person.character === undefined || s.characters.includes(person.character);

  return days.flatMap((day) => {
    const own = day.sceneIds.flatMap((id) => byId.get(id) ?? []).filter(appears);
    if (own.length === 0) return [];
    const ids = new Set(own.map((s) => s.id));
    const inDay = needs.filter((n) => ids.has(n.sceneId));
    const bring = inDay.filter((n) => n.responsibleId === person.id);
    const forScenes =
      person.character === undefined
        ? []
        : inDay.filter((n) => ACTOR_CATEGORIES.has(n.category) && n.responsibleId !== person.id);
    const locations = [...new Map(own.map((s) => [s.location.name, s.location])).values()];
    return [
      {
        number: day.number,
        ...(day.date ? { date: day.date } : {}),
        ...(day.callTime ? { callTime: day.callTime } : {}),
        ...(day.wrapTime ? { wrapTime: day.wrapTime } : {}),
        scenes: own,
        locations,
        bring,
        forScenes,
      },
    ];
  });
}

/** Días de margen después de la última jornada antes de que el enlace deje de abrir. */
export const LINK_GRACE_DAYS = 7;

/** Fin del día (UTC) una semana después de la última jornada con fecha; null si ninguna tiene fecha. */
export function linkExpiry(dates: readonly (string | undefined)[]): string | null {
  const known = dates.filter((d): d is string => Boolean(d)).sort();
  if (known.length === 0) return null;
  const [y, m, d] = known[known.length - 1].split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + LINK_GRACE_DAYS, 23, 59, 59)).toISOString();
}

export type LinkState = "activo" | "caducado" | "revocado";

export function linkState(link: { expiresAt: string; revokedAt?: string }, now: Date): LinkState {
  if (link.revokedAt) return "revocado";
  return new Date(link.expiresAt).getTime() <= now.getTime() ? "caducado" : "activo";
}

/** 128 bits en base64url sin relleno son 22 caracteres. Lo demás no se busca siquiera. */
export const isTokenShape = (token: string) => /^[A-Za-z0-9_-]{22}$/.test(token);
