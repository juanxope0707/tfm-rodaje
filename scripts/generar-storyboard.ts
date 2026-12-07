/**
 * Dibuja las viñetas del storyboard del proyecto de ejemplo con el proveedor de imágenes que haya
 * (RF-14 a RF-16, ADR-005). Primero una ficha por personaje y luego cada plano, con las fichas de
 * quien sale como referencia. Las imágenes quedan en `public/storyboard/marea-baja/` y la lista en
 * `src/content/storyboard-marea-baja.json`, que es lo que lee la página.
 *
 *   npm run storyboard:ejemplo                          todo lo que falte, con OpenAI si hay clave
 *   npm run storyboard:ejemplo -- --proveedor gemini    con Gemini
 *   npm run storyboard:ejemplo -- --solo esc-3          una escena
 *   npm run storyboard:ejemplo -- --rehacer             vuelve a dibujar lo que ya existe
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import sharp from "sharp";
import {
  dibujar,
  promptFichaPersonaje,
  promptVineta,
  type GeneradorImagenes,
  type Personaje,
  type ResultadoImagen,
} from "@/application/storyboard";
import { DEMO } from "@/content/demo";
import { PERSONAJES_VISUALES } from "@/content/ejemplo-personajes";
import { APARICIONES, STORYBOARD, type Plano } from "@/content/ejemplo-produccion";
import { GeneradorGemini } from "@/infrastructure/imagenes/gemini";
import { GeneradorOpenAI } from "@/infrastructure/imagenes/openai";

type Entrada = { archivo: string } | { motivo: string };
interface Manifiesto {
  proveedor: string | null;
  vinetas: Record<string, Entrada>;
}

const RAIZ = process.cwd();
const CARPETA = path.join(RAIZ, "public", "storyboard", "marea-baja");
const CARPETA_FICHAS = path.join(CARPETA, "personajes");
const MANIFIESTO = path.join(RAIZ, "src", "content", "storyboard-marea-baja.json");

const args = process.argv.slice(2);
const opcion = (nombre: string) => {
  const i = args.indexOf(`--${nombre}`);
  return i >= 0 ? args[i + 1] : undefined;
};
const rehacer = args.includes("--rehacer");
const solo = opcion("solo");

function elegirGenerador(): GeneradorImagenes {
  const pedido = opcion("proveedor");
  const openai = process.env.OPENAI_API_KEY;
  const gemini = process.env.GEMINI_API_KEY;
  if ((pedido ?? (openai ? "openai" : "gemini")) === "openai") {
    if (!openai) throw new Error("Falta OPENAI_API_KEY en .env.local");
    return new GeneradorOpenAI(openai, process.env.OPENAI_IMAGE_MODEL || undefined);
  }
  if (!gemini) throw new Error("Falta GEMINI_API_KEY (o OPENAI_API_KEY) en .env.local");
  return new GeneradorGemini(gemini, process.env.GEMINI_IMAGE_MODEL || undefined);
}

/** Quién sale en el plano: los nombrados en la descripción; si no nombra a nadie, los de la escena. */
function personajesDe(plano: Plano): Personaje[] {
  const nombrados = Object.values(PERSONAJES_VISUALES).filter((p) => {
    const nombre = p.nombre.charAt(0) + p.nombre.slice(1).toLowerCase();
    return plano.descripcion.includes(nombre) || (p.nombre === "FARO" && /\bperro\b/i.test(plano.descripcion));
  });
  if (nombrados.length || plano.tipo === "PD") return nombrados;
  return (APARICIONES[plano.escenaId] ?? []).flatMap((n) => PERSONAJES_VISUALES[n] ?? []);
}

/** Solo un rechazo por contenido se guarda como motivo de la viñeta (RF-16). */
const esRechazo = (motivo: string) => motivo.includes("la ha rechazado");

async function ficha(generador: GeneradorImagenes, personaje: Personaje): Promise<Uint8Array | null> {
  const archivo = path.join(CARPETA_FICHAS, `${personaje.nombre}.png`);
  if (existsSync(archivo) && !rehacer) return readFileSync(archivo);
  console.log(`Ficha de ${personaje.nombre}...`);
  const r = await dibujar(generador, { prompt: promptFichaPersonaje(personaje), referencias: [], formato: "1:1" });
  if (!r.ok) {
    if (!esRechazo(r.motivo)) throw new Error(r.motivo);
    console.warn(`  sin ficha: ${r.motivo}`);
    return null;
  }
  const png = await sharp(r.imagen).resize(768).grayscale().png({ compressionLevel: 9 }).toBuffer();
  writeFileSync(archivo, png);
  return png;
}

async function main() {
  const generador = elegirGenerador();
  mkdirSync(CARPETA_FICHAS, { recursive: true });
  const manifiesto: Manifiesto = existsSync(MANIFIESTO)
    ? JSON.parse(readFileSync(MANIFIESTO, "utf8"))
    : { proveedor: null, vinetas: {} };
  const fichas = new Map<string, Uint8Array | null>();

  for (const escena of DEMO.scenes) {
    if (solo && escena.id !== solo) continue;
    const planos = STORYBOARD.filter((p) => p.escenaId === escena.id);
    for (const [i, plano] of planos.entries()) {
      const id = `${escena.id}-${i + 1}`;
      const destino = path.join(CARPETA, `${id}.webp`);
      if (existsSync(destino) && !rehacer) continue;

      const personajes = personajesDe(plano);
      const referencias: Uint8Array[] = [];
      for (const p of personajes) {
        if (!fichas.has(p.nombre)) fichas.set(p.nombre, await ficha(generador, p));
        const f = fichas.get(p.nombre);
        if (f) referencias.push(f);
      }

      console.log(`${id} · ${plano.tipo} · ${plano.descripcion}`);
      const prompt = promptVineta({
        encabezado: escena.heading,
        momento: escena.timeOfDay,
        tamano: plano.tipo,
        descripcion: plano.descripcion,
        movimiento: plano.movimiento,
        personajes,
      });
      const r: ResultadoImagen = await dibujar(generador, { prompt, referencias, formato: "3:2" });
      if (r.ok) {
        await sharp(r.imagen).resize(1280).grayscale().webp({ quality: 78 }).toFile(destino);
        manifiesto.vinetas[id] = { archivo: `/storyboard/marea-baja/${id}.webp` };
      } else {
        // Sin saldo, clave mala o caída: se para sin apuntar nada, para reintentar luego.
        if (!esRechazo(r.motivo)) throw new Error(r.motivo);
        console.warn(`  rechazada: ${r.motivo}`);
        manifiesto.vinetas[id] = { motivo: r.motivo };
      }
      manifiesto.proveedor = generador.nombre;
      writeFileSync(MANIFIESTO, `${JSON.stringify(manifiesto, null, 2)}\n`);
    }
  }
  console.log("Hecho.");
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
