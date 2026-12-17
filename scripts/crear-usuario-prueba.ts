/**
 * Crea el usuario de prueba (RF-18, ADR-023) con un proyecto de datos inventados: el guion de "Marea baja"
 * y su equipo y reparto ficticios. Se puede repetir: si ya están, no duplica nada.
 *
 *   TEST_USER_PASSWORD=… npm run usuario:prueba
 *
 * Lee de `.env.local` NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, SUPABASE_SECRET_KEY,
 * TEST_USER_PASSWORD y, si está, TEST_USER_EMAIL (por defecto prueba@tfm-rodaje.test). La clave secreta solo
 * da de alta la cuenta; el proyecto y el equipo se guardan con la sesión del propio usuario (RLS).
 * No imprime ninguna clave ni la contraseña.
 */
import { createClient } from "@supabase/supabase-js";
import { prepareTestAccount, type AccountAdmin, type TestSeed, type UserSession } from "@/application/cuenta-prueba";
import { MAREA_BAJA } from "@/content/ejemplos/marea-baja";
import { RepositorioEquipoSupabase } from "@/infrastructure/supabase/repositorio-equipo";
import { RepositorioProyectosSupabase } from "@/infrastructure/supabase/repositorio-proyectos";

const env = (nombre: string) => process.env[nombre]?.trim() ?? "";
const url = env("NEXT_PUBLIC_SUPABASE_URL");
const publica = env("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY");
const secreta = env("SUPABASE_SECRET_KEY");
const email = env("TEST_USER_EMAIL") || "prueba@tfm-rodaje.test";
const password = env("TEST_USER_PASSWORD");

const faltan = Object.entries({
  NEXT_PUBLIC_SUPABASE_URL: url,
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: publica,
  SUPABASE_SECRET_KEY: secreta,
  TEST_USER_PASSWORD: password,
})
  .filter(([, v]) => !v)
  .map(([k]) => k);
if (faltan.length) {
  console.error(`Faltan variables de entorno: ${faltan.join(", ")}`);
  process.exit(1);
}

const sinSesionGuardada = { auth: { persistSession: false, autoRefreshToken: false } };

const admin: AccountAdmin = {
  async ensureUser(correo, clave) {
    const supabase = createClient(url, secreta, sinSesionGuardada);
    const { error } = await supabase.auth.admin.createUser({ email: correo, password: clave, email_confirm: true });
    if (!error) return "created";
    if (error.code === "email_exists" || error.status === 422) return "existing";
    throw new Error(`No se pudo crear el usuario: ${error.message}`);
  },
};

async function abrirSesion(correo: string, clave: string): Promise<UserSession | null> {
  const supabase = createClient(url, publica, sinSesionGuardada);
  const { error } = await supabase.auth.signInWithPassword({ email: correo, password: clave });
  if (error) return null;
  const cliente = async () => supabase;
  return { projects: new RepositorioProyectosSupabase(cliente), crew: new RepositorioEquipoSupabase(cliente) };
}

const semilla: TestSeed = {
  title: "Marea baja (proyecto de prueba)",
  fileName: "marea-baja.fountain",
  source: MAREA_BAJA.guion,
  crew: [
    ...MAREA_BAJA.equipo.map((m) => ({ name: m.nombre, role: m.puesto })),
    // Quien solo pone la voz no se cita en las hojas
    ...MAREA_BAJA.reparto.filter((i) => !i.soloVoz).map((i) => ({ name: i.nombre, role: "Intérprete", character: i.personaje })),
  ],
};

async function main() {
  const r = await prepareTestAccount({ admin, openSession: abrirSesion }, { email, password }, semilla);
  if (!r.ok) {
    console.error(r.error);
    process.exitCode = 1;
    return;
  }
  console.log(`Usuario ${email}: ${r.user === "created" ? "creado" : "ya existía"}.`);
  console.log(
    r.project === "created"
      ? `Proyecto "${semilla.title}" creado con ${r.crewAdded} personas de equipo y reparto.`
      : `El proyecto "${semilla.title}" ya estaba.`,
  );
  if (r.crewSkipped.length) console.log(`Sin añadir (su personaje no habla en el guion): ${r.crewSkipped.join(", ")}.`);
}

main().catch((e: unknown) => {
  console.error(e instanceof Error ? e.message : e);
  process.exitCode = 1;
});
