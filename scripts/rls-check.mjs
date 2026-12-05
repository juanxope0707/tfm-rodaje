// Lanza supabase/checks/rls_aislamiento.sql contra el proyecto enlazado y muestra el informe.
// Usa el token personal de .env.supabase (lo lee del fichero para no coger otro token global).
// Uso: npm run check:rls
import { readFileSync } from "node:fs";

const env = Object.fromEntries(
  readFileSync(".env.supabase", "utf8")
    .split(/\r?\n/)
    .filter((line) => /^[A-Z_]+=/.test(line))
    .map((line) => {
      const i = line.indexOf("=");
      return [line.slice(0, i), line.slice(i + 1).trim()];
    }),
);

const token = env.SUPABASE_ACCESS_TOKEN;
if (!token) throw new Error("Falta SUPABASE_ACCESS_TOKEN en .env.supabase");
const ref = readFileSync("supabase/.temp/project-ref", "utf8").trim();
const query = readFileSync("supabase/checks/rls_aislamiento.sql", "utf8");

const res = await fetch(`https://api.supabase.com/v1/projects/${ref}/database/query`, {
  method: "POST",
  headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
  body: JSON.stringify({ query }),
});
const body = await res.text();
const match = body.match(/INFORME RLS[\s\S]*/);
if (!match) {
  console.error(`Respuesta inesperada (${res.status}):\n${body}`);
  process.exitCode = 1;
} else {
  const raw = JSON.parse(`"${match[0].replace(/"[\s\S]*$/, "")}"`);
  const report = raw.split(/\n\s*CONTEXT:/)[0].trimEnd();
  console.log(report);
  // exitCode en vez de process.exit: en Windows, salir a la fuerza tras fetch rompe libuv.
  process.exitCode = report.includes("FALLO") ? 1 : 0;
}
