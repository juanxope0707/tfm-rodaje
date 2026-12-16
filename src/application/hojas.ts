import { z } from "zod";
import {
  isTokenShape,
  linkExpiry,
  linkState,
  personalSheet,
  type PersonalSheetDay,
  type SheetLocation,
  type SheetScene,
} from "@/domain/call-sheet";
import { speakersOf } from "./analizar-guion";
import type { StoredPlace } from "./localizaciones";
import type { NeedRepository } from "./necesidades";
import { planOf, type PlanRepository } from "./plan";
import type { ProjectRepository, StoredProject } from "./proyectos";

/**
 * Equipo y hojas de rodaje por persona con enlace (RF-11, ADR-006, ADR-022). El organizador apunta quién
 * va (y qué personaje hace, si es intérprete), reparte las necesidades y crea un enlace para cada persona.
 * El enlace lleva un token de 128 bits; en la base de datos solo se guarda su hash. La hoja pública se
 * abre con ese token, sin cuenta, y enseña solo lo de esa persona. Los casos de uso solo hablan con puertos.
 */

// ── Modelo y puertos ────────────────────────────────────────────────────────

export interface CrewMember {
  id: string;
  name: string;
  role: string;
  /** Si es intérprete, el personaje del guion que hace. */
  character?: string;
}

export interface NewCrewMember {
  name: string;
  role: string;
  character?: string;
}

export interface CrewRepository {
  list(projectId: string): Promise<CrewMember[]>;
  add(projectId: string, member: NewCrewMember): Promise<string>;
  /** Devuelve false si no existe o no es del usuario. Sus enlaces se borran con él. */
  remove(projectId: string, memberId: string): Promise<boolean>;
}

export interface CallLink {
  id: string;
  crewMemberId: string;
  expiresAt: string;
  revokedAt?: string;
}

export interface CallLinkRepository {
  list(projectId: string): Promise<CallLink[]>;
  create(projectId: string, link: { crewMemberId: string; tokenHash: string; expiresAt: string }): Promise<string>;
  /** Marca como revocados los enlaces dados (los ya revocados se quedan como estaban). */
  revoke(projectId: string, linkIds: readonly string[], at: string): Promise<number>;
}

/** Busca un enlace por el hash de su token, en cualquier proyecto: solo lo usa la hoja pública. */
export interface CallLinkLookup {
  find(tokenHash: string): Promise<(CallLink & { projectId: string }) | null>;
}

export interface TokenService {
  /** Token aleatorio de 128 bits en base64url (22 caracteres). */
  generate(): string;
  /** SHA-256 del token en hexadecimal (64 caracteres). */
  hash(token: string): string;
}

/** Quién puede llevar una necesidad: el puerto de necesidades más asignar responsable. */
export interface NeedAssigner {
  setResponsible(projectId: string, needId: string, memberId: string | null): Promise<boolean>;
}

// ── Equipo ──────────────────────────────────────────────────────────────────

const Id = z.string().uuid();

/** Personajes del guion guardado: los que hablan en alguna escena. */
export const charactersOf = (project: StoredProject) => [...new Set(project.scenes.flatMap((s) => speakersOf(s.elements)))];

const CrewInput = z.object({
  name: z.string().trim().min(1, "Escribe el nombre.").max(100, "El nombre no puede pasar de 100 caracteres."),
  role: z.string().trim().min(1, "Escribe qué hace en el rodaje.").max(100, "El puesto no puede pasar de 100 caracteres."),
  character: z
    .string()
    .trim()
    .max(100)
    .optional()
    .transform((v) => v || undefined),
});
export type CrewInput = z.input<typeof CrewInput>;

export const MAX_CREW = 200;

export type Result<T = object> = ({ ok: true } & T) | { ok: false; error: string };

export async function addCrewMember(
  deps: { crew: CrewRepository; projects: Pick<ProjectRepository, "get"> },
  projectId: string,
  input: unknown,
): Promise<Result<{ id: string }>> {
  const parsed = CrewInput.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };
  const project = Id.safeParse(projectId).success ? await deps.projects.get(projectId) : null;
  if (!project) return { ok: false, error: "No se encuentra el proyecto." };

  const { character } = parsed.data;
  if (character && !charactersOf(project).includes(character)) {
    return { ok: false, error: "Ese personaje no sale en el guion." };
  }
  const crew = await deps.crew.list(project.id);
  if (crew.length >= MAX_CREW) return { ok: false, error: `Como mucho ${MAX_CREW} personas por proyecto.` };
  if (character && crew.some((m) => m.character === character)) {
    return { ok: false, error: "Ese personaje ya tiene intérprete." };
  }
  const id = await deps.crew.add(project.id, { name: parsed.data.name, role: parsed.data.role, character });
  return { ok: true, id };
}

export async function removeCrewMember(crew: CrewRepository, projectId: string, memberId: string): Promise<boolean> {
  if (!Id.safeParse(projectId).success || !Id.safeParse(memberId).success) return false;
  return crew.remove(projectId, memberId);
}

/** RF-11: lo que "le toca traer" a cada persona son las necesidades que tiene asignadas. */
export async function assignNeed(
  deps: { needs: NeedAssigner; crew: Pick<CrewRepository, "list"> },
  projectId: string,
  needId: string,
  memberId: string,
): Promise<boolean> {
  if (!Id.safeParse(projectId).success || !Id.safeParse(needId).success) return false;
  if (memberId === "") return deps.needs.setResponsible(projectId, needId, null);
  if (!(await deps.crew.list(projectId)).some((m) => m.id === memberId)) return false;
  return deps.needs.setResponsible(projectId, needId, memberId);
}

// ── Enlaces ─────────────────────────────────────────────────────────────────

/**
 * Crea el enlace de una persona. Caduca una semana después de la última jornada con fecha, así que el
 * plan tiene que tener fechas. Un enlace nuevo sustituye al anterior: los que seguían activos se revocan.
 * El token en claro solo se devuelve aquí, una vez; después solo existe su hash.
 */
export async function createCallLink(
  deps: {
    crew: Pick<CrewRepository, "list">;
    links: CallLinkRepository;
    plans: Pick<PlanRepository, "get">;
    tokens: TokenService;
  },
  projectId: string,
  memberId: string,
  now: Date,
): Promise<Result<{ token: string; expiresAt: string }>> {
  if (!Id.safeParse(projectId).success || !Id.safeParse(memberId).success) {
    return { ok: false, error: "No se encuentra esa persona." };
  }
  if (!(await deps.crew.list(projectId)).some((m) => m.id === memberId)) {
    return { ok: false, error: "No se encuentra esa persona." };
  }
  const expiresAt = linkExpiry((await deps.plans.get(projectId)).map((d) => d.date));
  if (!expiresAt) {
    return {
      ok: false,
      error: "Pon fecha a las jornadas en el plan y guárdalo: el enlace caduca una semana después de la última.",
    };
  }
  if (new Date(expiresAt) <= now) {
    return { ok: false, error: "El rodaje ya terminó hace más de una semana: el enlace nacería caducado." };
  }

  const previous = (await deps.links.list(projectId)).filter(
    (l) => l.crewMemberId === memberId && linkState(l, now) === "activo",
  );
  if (previous.length) await deps.links.revoke(projectId, previous.map((l) => l.id), now.toISOString());

  const token = deps.tokens.generate();
  await deps.links.create(projectId, { crewMemberId: memberId, tokenHash: deps.tokens.hash(token), expiresAt });
  return { ok: true, token, expiresAt };
}

export async function revokeCallLink(links: CallLinkRepository, projectId: string, linkId: string, now: Date) {
  if (!Id.safeParse(projectId).success || !Id.safeParse(linkId).success) return false;
  return (await links.revoke(projectId, [linkId], now.toISOString())) > 0;
}

// ── Hoja pública ────────────────────────────────────────────────────────────

/** Une cada escena con su sitio real (dirección y punto del mapa) y sus personajes. */
export function sheetScenesOf(project: StoredProject, places: readonly StoredPlace[]): SheetScene[] {
  return project.scenes.map((s) => {
    const place = places.find((p) => p.sets.some((set) => set.name === s.setName));
    const location: SheetLocation = place
      ? {
          name: place.name,
          ...(place.address ? { address: place.address } : {}),
          ...(place.latitude !== undefined && place.longitude !== undefined
            ? { latitude: place.latitude, longitude: place.longitude }
            : {}),
        }
      : { name: s.placeName ?? s.setName };
    return {
      id: s.id,
      order: s.order,
      ...(s.number ? { number: s.number } : {}),
      heading: s.heading,
      setName: s.setName,
      eighths: s.eighths,
      characters: speakersOf(s.elements),
      location,
    };
  });
}

export interface PublicSheet {
  projectTitle: string;
  person: CrewMember;
  expiresAt: string;
  days: PersonalSheetDay[];
}

export type OpenResult = { ok: true; sheet: PublicSheet } | { ok: false; reason: "no-encontrado" | "caducado" | "revocado" };

/**
 * Abre la hoja de una persona con el token del enlace. Un token con otra forma no se busca; uno que no
 * existe, caducado o revocado no enseña nada del proyecto. Todo se lee filtrado por el proyecto del enlace.
 */
export async function openCallSheet(
  deps: {
    lookup: CallLinkLookup;
    tokens: Pick<TokenService, "hash">;
    projects: Pick<ProjectRepository, "get">;
    plans: Pick<PlanRepository, "get">;
    needs: Pick<NeedRepository, "list">;
    places: { list(projectId: string): Promise<StoredPlace[]> };
    crew: Pick<CrewRepository, "list">;
  },
  token: string,
  now: Date,
): Promise<OpenResult> {
  if (!isTokenShape(token)) return { ok: false, reason: "no-encontrado" };
  const link = await deps.lookup.find(deps.tokens.hash(token));
  if (!link) return { ok: false, reason: "no-encontrado" };
  const state = linkState(link, now);
  if (state !== "activo") return { ok: false, reason: state };

  const [project, saved, needs, places, crew] = await Promise.all([
    deps.projects.get(link.projectId),
    deps.plans.get(link.projectId),
    deps.needs.list(link.projectId),
    deps.places.list(link.projectId),
    deps.crew.list(link.projectId),
  ]);
  const person = crew.find((m) => m.id === link.crewMemberId);
  if (!project || !person) return { ok: false, reason: "no-encontrado" };

  const days = planOf(project, saved).days.map((d, i) => ({ number: i + 1, ...d }));
  const accepted = needs
    .filter((n) => n.accepted)
    .map((n) => ({
      id: n.id,
      sceneId: n.sceneId,
      category: n.category,
      description: n.description,
      status: n.status,
      ...(n.responsibleId ? { responsibleId: n.responsibleId } : {}),
    }));
  return {
    ok: true,
    sheet: {
      projectTitle: project.title,
      person,
      expiresAt: link.expiresAt,
      days: personalSheet(person, days, sheetScenesOf(project, places), accepted),
    },
  };
}
