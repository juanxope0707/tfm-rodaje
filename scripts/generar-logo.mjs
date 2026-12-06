// Genera propuestas de logo con la API de imágenes de OpenAI (cuenta personal, .env.local).
// Uso: node scripts/generar-logo.mjs <carpeta-de-salida>
// Las propuestas no se suben al repositorio: solo el logo elegido acaba en public/.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const salida = process.argv[2];
if (!salida) throw new Error("Falta la carpeta de salida");
mkdirSync(salida, { recursive: true });

const env = Object.fromEntries(
  readFileSync(".env.local", "utf8")
    .split(/\r?\n/)
    .filter((l) => /^[A-Z_]+=/.test(l))
    .map((l) => [l.slice(0, l.indexOf("=")), l.slice(l.indexOf("=") + 1).trim()]),
);
const clave = env.OPENAI_API_KEY;
if (!clave) throw new Error("Falta OPENAI_API_KEY en .env.local");
const cabeceras = { Authorization: `Bearer ${clave}`, "Content-Type": "application/json" };

// El modelo de imágenes más reciente disponible en la cuenta
const modelos = await (await fetch("https://api.openai.com/v1/models", { headers: cabeceras })).json();
const modelo = (modelos.data ?? [])
  .map((m) => m.id)
  .filter((id) => /^gpt-image-\d/.test(id) && !/mini/.test(id))
  .sort()
  .at(-1);
if (!modelo) throw new Error(`No hay modelo gpt-image disponible: ${JSON.stringify(modelos.error ?? {})}`);
console.log(`Modelo: ${modelo}`);

const BASE =
  "App icon for a film production planning web app called 'Del guion al rodaje' (from script to shoot). " +
  "Modern, minimal, flat vector style with subtle depth, like a premium macOS or iOS app icon. " +
  "Rounded-square tile filled with a smooth diagonal gradient from bright cyan #00BEFF (top left) to blue #0080FF (bottom right), " +
  "a soft inner glass highlight on the top edge. A single clean white symbol centered, bold simple shapes, " +
  "readable at 32 pixels. No text, no letters, no words. Transparent background outside the tile.";

const CONCEPTOS = [
  ["claqueta-guion", "Symbol: a film clapperboard whose lower part is a script page with a folded corner and three short lines."],
  ["plano-calendario", "Symbol: a film frame (viewfinder corners) containing a tiny calendar grid with one highlighted day."],
  ["claqueta-camino", "Symbol: an open clapperboard with a dotted path going from a small page icon to a play triangle."],
  ["pagina-claqueta", "Symbol: a sheet of paper whose top edge turns into the striped hinged arm of a clapperboard."],
];

for (const [nombre, concepto] of CONCEPTOS) {
  const res = await fetch("https://api.openai.com/v1/images/generations", {
    method: "POST",
    headers: cabeceras,
    body: JSON.stringify({
      model: modelo,
      prompt: `${BASE} ${concepto}`,
      size: "1024x1024",
      background: "transparent",
      output_format: "png",
      quality: "high",
      n: 1,
    }),
  });
  const datos = await res.json();
  if (!res.ok) {
    console.error(`${nombre}: error ${res.status} ${datos.error?.message ?? ""}`);
    continue;
  }
  const ruta = join(salida, `${nombre}.png`);
  writeFileSync(ruta, Buffer.from(datos.data[0].b64_json, "base64"));
  console.log(`Guardado ${ruta}`);
}
