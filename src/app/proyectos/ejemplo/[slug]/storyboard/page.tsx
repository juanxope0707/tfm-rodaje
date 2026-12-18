import { ImageOff, Sparkles } from "lucide-react";
import Image from "next/image";
import { ChipLuz } from "@/components/chips";
import { TIPOS_PLANO, type TipoPlano, type Vineta } from "@/content/ejemplos/tipos";
import { ejemploDe, tituloDe } from "../ejemplo";

// Ejemplo estático: la validación de navegación instantánea no aplica (ADR-024).
export const instant = false;

export function generateMetadata({ params }: PageProps<"/proyectos/ejemplo/[slug]/storyboard">) {
  return tituloDe(params, "Storyboard");
}

const TRAZO = { fill: "none", stroke: "#334155", strokeWidth: 1.6, strokeLinecap: "round", strokeLinejoin: "round" } as const;

/** Boceto a lápiz según el tamaño del plano. En la versión con IA, aquí va la viñeta generada. */
function Boceto({ tipo }: { tipo: TipoPlano }) {
  return (
    <svg viewBox="0 0 160 90" aria-hidden className="block h-auto w-full">
      <rect width="160" height="90" fill="#f1f5f9" />
      {tipo === "PG" && (
        <g {...TRAZO}>
          <path d="M0 64H160" />
          <path d="M14 64V30h26v34M110 64V22h34v42" />
          <path d="M20 38h6M30 38h6M20 48h6M30 48h6M118 30h8M130 30h8M118 42h8M130 42h8" />
          <circle cx="76" cy="50" r="3" />
          <path d="M76 53v8M76 61l-3 5M76 61l3 5M72 56h8" />
        </g>
      )}
      {tipo === "PA" && (
        <g {...TRAZO}>
          <circle cx="80" cy="26" r="8" />
          <path d="M66 90V52c0-10 6-15 14-15s14 5 14 15v38" />
          <path d="M66 54l-6 22M94 54l6 22" />
          <path d="M0 74h40M120 74h40" />
        </g>
      )}
      {tipo === "PM" && (
        <g {...TRAZO}>
          <circle cx="80" cy="34" r="12" />
          <path d="M50 90c0-22 12-32 30-32s30 10 30 32" />
          <path d="M120 20h28v40h-28z" />
        </g>
      )}
      {tipo === "PP" && (
        <g {...TRAZO}>
          <ellipse cx="80" cy="44" rx="22" ry="27" />
          <path d="M71 40h4M85 40h4M78 50l2 4h-3M72 60c5 3 11 3 16 0" />
          <path d="M44 90c4-12 14-17 36-17s32 5 36 17" />
        </g>
      )}
      {tipo === "PD" && (
        <g {...TRAZO}>
          <rect x="46" y="20" width="68" height="50" rx="8" />
          <circle cx="80" cy="45" r="14" />
          <path d="M80 45V36M80 45l7 4" />
          <path d="M10 82c18-8 30-8 40-2" />
        </g>
      )}
      {tipo === "CP" && (
        <g {...TRAZO}>
          <path d="M0 90V52c10-12 24-18 40-14 10 3 16 14 16 52" fill="#cbd5e1" />
          <circle cx="104" cy="36" r="11" />
          <path d="M80 90c0-20 10-30 24-30s24 10 24 30" />
        </g>
      )}
    </svg>
  );
}

export default async function Storyboard({ params }: PageProps<"/proyectos/ejemplo/[slug]/storyboard">) {
  const { proyecto, escenas } = await ejemploDe(params);
  const { vinetas } = proyecto;
  const dibujadas: Record<string, Vineta | undefined> = vinetas.vinetas;
  return (
    <div className="flex flex-col gap-5">
      <p className="flex items-start gap-2 text-[13.5px] text-muted-foreground">
        <Sparkles aria-hidden className="mt-0.5 size-4 shrink-0 text-[var(--marca)]" />
        {vinetas.proveedor
          ? `Cada plano del guion dibujado a lápiz con ${vinetas.proveedor}, con los mismos personajes en todas las viñetas.`
          : "Cada plano del guion, a la espera de dibujarse. Mientras tanto se ve un esquema según el tamaño del plano."}
      </p>
      {escenas.map((e) => {
        const planos = proyecto.storyboard.filter((p) => p.escenaId === e.id);
        if (!planos.length) return null;
        return (
          <section key={e.id} aria-labelledby={`sb-${e.id}`} className="aparecer flex flex-col gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="titular grid size-7 place-items-center rounded-none bg-[var(--vidrio-fondo)] text-[13px]">{e.order}</span>
              <h2 id={`sb-${e.id}`} className="titular text-[14px] uppercase">
                {e.heading}
              </h2>
              <ChipLuz luz={e.timeOfDay} />
            </div>
            <ol className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {planos.map((p, i) => {
                const vineta = dibujadas[`${e.id}-${i + 1}`];
                return (
                <li key={i} className="superficie flex flex-col overflow-hidden">
                  <div className="relative">
                    {vineta && "archivo" in vineta ? (
                      <Image
                        src={vineta.archivo}
                        alt={p.descripcion}
                        width={1280}
                        height={853}
                        sizes="(min-width: 1280px) 33vw, (min-width: 640px) 50vw, 100vw"
                        className="block aspect-[3/2] h-auto w-full bg-white object-cover"
                      />
                    ) : (
                      <Boceto tipo={p.tipo} />
                    )}
                    <span className="absolute left-2 top-2 rounded-none bg-[#0b1a2e]/85 px-1.5 py-0.5 text-[11px] font-bold text-[#ffffff]">
                      {e.order}.{i + 1} · {p.tipo}
                    </span>
                  </div>
                  <div className="flex flex-col gap-0.5 p-3">
                    <p className="text-[12px] font-semibold text-muted-foreground">
                      {TIPOS_PLANO[p.tipo]}
                      {p.movimiento ? ` · ${p.movimiento}` : ""}
                    </p>
                    <p className="text-[13.5px]">{p.descripcion}</p>
                    {vineta && "motivo" in vineta && (
                      <p className="mt-1 flex items-start gap-1.5 text-[12px] text-muted-foreground">
                        <ImageOff aria-hidden className="mt-0.5 size-3.5 shrink-0" />
                        Sin viñeta: {vineta.motivo}
                      </p>
                    )}
                  </div>
                </li>
                );
              })}
            </ol>
          </section>
        );
      })}
    </div>
  );
}
