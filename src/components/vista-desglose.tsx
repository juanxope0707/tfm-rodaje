"use client";

import {
  CalendarDays,
  ClipboardList,
  FileText,
  ListTree,
  MapPin,
  PenLine,
  ScrollText,
  Users,
  type LucideIcon,
} from "lucide-react";
import { useId, useRef, useState, type KeyboardEvent } from "react";
import type { ScriptAnalysis, SceneBreakdown } from "@/application/analizar-guion";
import { ChipLuz, ChipNeutro, dias, paginas } from "@/components/chips";

type Pestana = "escenas" | "localizaciones" | "plan" | "personajes" | "guion";

const PESTANAS: { id: Pestana; texto: string; Icono: LucideIcon }[] = [
  { id: "escenas", texto: "Escenas", Icono: ListTree },
  { id: "localizaciones", texto: "Localizaciones", Icono: MapPin },
  { id: "plan", texto: "Plan de rodaje", Icono: CalendarDays },
  { id: "personajes", texto: "Personajes", Icono: Users },
  { id: "guion", texto: "Guion", Icono: ScrollText },
];

const PROXIMAMENTE: { Icono: LucideIcon; titulo: string; texto: string }[] = [
  { Icono: ClipboardList, titulo: "Necesidades", texto: "Attrezzo, vestuario, vehículos e iluminación de cada escena." },
  { Icono: FileText, titulo: "Hojas de rodaje", texto: "La hoja de cada persona del equipo, lista para compartir." },
  { Icono: PenLine, titulo: "Storyboard", texto: "Personajes y viñetas con dibujos sencillos." },
];

export function VistaDesglose({ analisis, guion }: { analisis: ScriptAnalysis; guion?: string }) {
  const [activa, setActiva] = useState<Pestana>("escenas");
  const botones = useRef<(HTMLButtonElement | null)[]>([]);
  const base = useId();
  const escenaPorId = new Map(analisis.scenes.map((s) => [s.id, s]));
  const pestanas = guion ? PESTANAS : PESTANAS.filter((p) => p.id !== "guion");

  // Flechas, Inicio y Fin para moverse entre pestañas (patrón ARIA de pestañas)
  function teclado(e: KeyboardEvent<HTMLDivElement>) {
    const actual = pestanas.findIndex((p) => p.id === activa);
    const destino =
      e.key === "ArrowRight" ? (actual + 1) % pestanas.length
      : e.key === "ArrowLeft" ? (actual - 1 + pestanas.length) % pestanas.length
      : e.key === "Home" ? 0
      : e.key === "End" ? pestanas.length - 1
      : -1;
    if (destino < 0) return;
    e.preventDefault();
    setActiva(pestanas[destino].id);
    botones.current[destino]?.focus();
  }

  return (
    <div className="flex flex-col gap-5">
      <div role="tablist" aria-label="Partes del desglose" className="carril w-fit" onKeyDown={teclado}>
        {pestanas.map(({ id, texto, Icono }, i) => (
          <button
            key={id}
            ref={(el) => {
              botones.current[i] = el;
            }}
            type="button"
            role="tab"
            id={`${base}-tab-${id}`}
            aria-controls={`${base}-panel-${id}`}
            aria-selected={activa === id}
            tabIndex={activa === id ? 0 : -1}
            onClick={() => setActiva(id)}
            className="pestana"
          >
            <Icono aria-hidden className="size-4" />
            {texto}
          </button>
        ))}
      </div>

      <div
        role="tabpanel"
        id={`${base}-panel-${activa}`}
        aria-labelledby={`${base}-tab-${activa}`}
        tabIndex={0}
        className="rounded-[22px] focus-visible:outline-offset-4"
      >
        {activa === "escenas" && <Escenas escenas={analisis.scenes} />}
        {activa === "localizaciones" && <Localizaciones analisis={analisis} />}
        {activa === "plan" && <Plan analisis={analisis} escenaPorId={escenaPorId} />}
        {activa === "personajes" && <Personajes analisis={analisis} />}
        {activa === "guion" && guion && <Guion texto={guion} />}
      </div>

      <section aria-labelledby={`${base}-pronto`} className="mt-4 flex flex-col gap-3">
        <h2 id={`${base}-pronto`} className="titular text-[1.1rem]">
          Próximamente en el proyecto
        </h2>
        <div className="grid gap-3 md:grid-cols-3">
          {PROXIMAMENTE.map(({ Icono, titulo, texto }) => (
            <div key={titulo} className="superficie flex items-start gap-3 p-4 opacity-90">
              <span className="grid size-9 shrink-0 place-items-center rounded-[11px] border border-border text-[var(--marca)]">
                <Icono aria-hidden className="size-[18px]" />
              </span>
              <div>
                <p className="font-semibold">{titulo}</p>
                <p className="text-[13.5px] text-muted-foreground">{texto}</p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

function NumeroEscena({ escena }: { escena: SceneBreakdown }) {
  return (
    <span className="grid size-9 shrink-0 place-items-center rounded-full border border-border text-[13.5px] font-semibold">
      {escena.number ?? escena.order}
    </span>
  );
}

function Escenas({ escenas }: { escenas: SceneBreakdown[] }) {
  return (
    <ol className="grid gap-3 md:grid-cols-2">
      {escenas.map((escena, i) => (
        <li
          key={escena.id}
          className="aparecer superficie flex flex-col gap-2.5 p-4"
          style={{ "--retraso": `${i * 30}ms` } as React.CSSProperties}
        >
          <div className="flex items-start gap-3">
            <NumeroEscena escena={escena} />
            <div className="min-w-0 flex-1">
              <h3 className="text-[14.5px] font-semibold leading-snug">{escena.heading}</h3>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                <ChipLuz luz={escena.timeOfDay} />
                <ChipNeutro>{escena.intExt}</ChipNeutro>
                <ChipNeutro>{paginas(escena.eighths)}</ChipNeutro>
              </div>
            </div>
          </div>
          {escena.synopsis && <p className="text-[13.5px] leading-relaxed text-muted-foreground">{escena.synopsis}</p>}
          <p className="text-[13px]">
            <span className="text-muted-foreground">Hablan: </span>
            <span className="font-medium">{escena.characters.length ? escena.characters.join(", ") : "nadie"}</span>
          </p>
        </li>
      ))}
    </ol>
  );
}

function Localizaciones({ analisis }: { analisis: ScriptAnalysis }) {
  return (
    <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
      {analisis.places.map((sitio, i) => (
        <article
          key={sitio.location}
          className="aparecer superficie flex flex-col gap-3 p-4"
          style={{ "--retraso": `${i * 40}ms` } as React.CSSProperties}
        >
          <div className="flex items-start justify-between gap-2">
            <h3 className="flex items-center gap-2 text-[15px] font-semibold">
              <MapPin aria-hidden className="size-4 shrink-0 text-[var(--marca)]" />
              {sitio.location}
            </h3>
            <span className="titular shrink-0 text-[13px] text-[var(--marca)]">{dias(sitio.estimatedDays)}</span>
          </div>
          <ul className="flex flex-col gap-1 text-[13.5px] text-muted-foreground">
            {sitio.sets.map((set) => (
              <li key={set}>{set}</li>
            ))}
          </ul>
          <div className="mt-auto flex flex-wrap gap-1.5">
            {sitio.dayEighths > 0 && (
              <span className="inline-flex items-center gap-1.5">
                <ChipLuz luz="DIA" />
                <span className="text-[12.5px] text-muted-foreground">{paginas(sitio.dayEighths)}</span>
              </span>
            )}
            {sitio.nightEighths > 0 && (
              <span className="inline-flex items-center gap-1.5">
                <ChipLuz luz="NOCHE" />
                <span className="text-[12.5px] text-muted-foreground">{paginas(sitio.nightEighths)}</span>
              </span>
            )}
          </div>
          <p className="border-t border-border pt-2.5 text-[12.5px] text-muted-foreground">
            Dirección real y fechas: se añaden en el proyecto.
          </p>
        </article>
      ))}
    </div>
  );
}

function Plan({ analisis, escenaPorId }: { analisis: ScriptAnalysis; escenaPorId: Map<string, SceneBreakdown> }) {
  return (
    <div className="flex flex-col gap-3">
      <p className="text-[13.5px] text-muted-foreground">
        Primero las jornadas de día y luego las de noche. Dentro de cada una, las escenas se agrupan por sitio
        para no ir y volver.
      </p>
      <div className="grid items-start gap-3 md:grid-cols-2">
        {analisis.schedule.map((jornada, i) => (
          <article
            key={jornada.number}
            className="aparecer vidrio flex flex-col gap-3 p-4"
            style={{ "--retraso": `${i * 50}ms` } as React.CSSProperties}
          >
            <header className="flex items-center justify-between gap-2">
              <div>
                <h3 className="titular text-[1.1rem]">Jornada {jornada.number}</h3>
                <p className="text-[12.5px] text-muted-foreground">
                  {jornada.locations.join(" · ")} · {paginas(jornada.eighths)}
                </p>
              </div>
              <ChipLuz luz={jornada.light} />
            </header>
            <ol className="flex flex-col gap-2">
              {jornada.sceneIds.map((id) => {
                const escena = escenaPorId.get(id)!;
                return (
                  <li key={id} className="superficie flex items-center gap-3 px-3 py-2.5">
                    <NumeroEscena escena={escena} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13.5px] font-semibold">{escena.setName}</p>
                      <p className="truncate text-[12.5px] text-muted-foreground">
                        {escena.characters.length ? escena.characters.join(", ") : "Sin diálogo"}
                      </p>
                    </div>
                    <span className="shrink-0 text-[12.5px] font-medium text-muted-foreground">
                      {paginas(escena.eighths)}
                    </span>
                  </li>
                );
              })}
            </ol>
          </article>
        ))}
      </div>
    </div>
  );
}

function iniciales(nombre: string): string {
  return nombre
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0])
    .join("");
}

function Personajes({ analisis }: { analisis: ScriptAnalysis }) {
  return (
    <ul className="grid gap-3 md:grid-cols-3">
      {analisis.characters.map((personaje, i) => (
        <li
          key={personaje.name}
          className="aparecer superficie flex items-center gap-3 p-4"
          style={{ "--retraso": `${i * 40}ms` } as React.CSSProperties}
        >
          <span
            aria-hidden
            className="grid size-11 shrink-0 place-items-center rounded-full text-[15px] font-bold text-[#ffffff]"
            style={{ backgroundImage: "var(--degradado-marca)" }}
          >
            {iniciales(personaje.name)}
          </span>
          <div>
            <p className="font-semibold">{personaje.name}</p>
            <p className="text-[13px] text-muted-foreground">
              {personaje.sceneIds.length} {personaje.sceneIds.length === 1 ? "escena" : "escenas"} ·{" "}
              {paginas(personaje.eighths)}
            </p>
          </div>
        </li>
      ))}
    </ul>
  );
}

function Guion({ texto }: { texto: string }) {
  return (
    <div className="superficie overflow-hidden">
      <p className="border-b border-border px-5 py-3 text-[12.5px] text-muted-foreground">
        Formato Fountain: texto plano que cualquier programa de guion puede exportar.
      </p>
      <pre className="max-h-[70vh] overflow-auto whitespace-pre-wrap px-5 py-4 font-mono text-[13px] leading-relaxed">
        {texto}
      </pre>
    </div>
  );
}
