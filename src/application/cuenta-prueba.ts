import { z } from "zod";
import { addCrewMember, type CrewRepository, type NewCrewMember } from "./hojas";
import { createProjectFromScript, type ProjectRepository } from "./proyectos";

/**
 * Usuario de prueba con datos inventados (RF-18, ADR-023). Crea la cuenta si falta, entra con ella y le
 * deja un proyecto con un guion de ejemplo y su equipo, usando los mismos casos de uso que la app: el
 * proyecto se guarda con la sesión del usuario y pasa por la RLS como cualquier otro. Se puede repetir.
 */

// ── Puertos ─────────────────────────────────────────────────────────────────

/** Alta de usuarios: lo único que necesita la clave secreta. Nunca cambia la contraseña de uno que ya existe. */
export interface AccountAdmin {
  ensureUser(email: string, password: string): Promise<"created" | "existing">;
}

/** Repositorios con la sesión del usuario, o null si el correo y la contraseña no encajan. */
export interface UserSession {
  projects: ProjectRepository;
  crew: CrewRepository;
}

export interface TestSeed {
  title: string;
  fileName: string;
  source: string;
  crew: NewCrewMember[];
}

// ── Caso de uso ─────────────────────────────────────────────────────────────

/** Dominios reservados para pruebas (RFC 2606 y RFC 6761): ningún correo así es de una persona real. */
const RESERVED = /@([a-z0-9-]+\.)*([a-z0-9-]+\.(test|example|invalid)|example\.(com|org|net))$/i;

const Account = z.object({
  email: z
    .string()
    .trim()
    .email("Ese correo no es válido.")
    .regex(RESERVED, "El usuario de prueba tiene que usar un dominio reservado (.test, .example, .invalid o example.com)."),
  password: z.string().min(8, "La contraseña tiene que tener al menos 8 caracteres."),
});

export type TestAccountResult =
  | { ok: true; user: "created" | "existing"; project: "created" | "existing"; crewAdded: number; crewSkipped: string[] }
  | { ok: false; error: string };

export async function prepareTestAccount(
  deps: { admin: AccountAdmin; openSession(email: string, password: string): Promise<UserSession | null> },
  account: { email: string; password: string },
  seed: TestSeed,
): Promise<TestAccountResult> {
  const parsed = Account.safeParse(account);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };
  const { email, password } = parsed.data;

  const user = await deps.admin.ensureUser(email, password);
  const session = await deps.openSession(email, password);
  if (!session) {
    return { ok: false, error: "El usuario ya existe con otra contraseña. Usa la suya o bórralo desde Supabase." };
  }

  const existing = (await session.projects.list()).find((p) => p.title === seed.title);
  if (existing) return { ok: true, user, project: "existing", crewAdded: 0, crewSkipped: [] };

  const created = await createProjectFromScript(session.projects, {
    title: seed.title,
    fileName: seed.fileName,
    source: seed.source,
  });
  if (!created.ok) return created;

  let crewAdded = 0;
  const crewSkipped: string[] = [];
  for (const member of seed.crew) {
    const r = await addCrewMember({ crew: session.crew, projects: session.projects }, created.id, member);
    if (r.ok) crewAdded++;
    else crewSkipped.push(member.name);
  }
  return { ok: true, user, project: "created", crewAdded, crewSkipped };
}
