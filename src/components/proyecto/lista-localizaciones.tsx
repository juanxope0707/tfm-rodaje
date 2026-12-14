import { AlertTriangle, CheckCircle2, Clock3, ExternalLink, MapPin, Moon, Sun, XCircle } from "lucide-react";
import { dias, paginas } from "@/components/chips";
import type { EstadoPermiso } from "@/content/ejemplos/tipos";
import { permitNotice } from "@/domain/locations";
import { enlaceMapa, mapaIncrustado } from "@/infrastructure/mapas/openstreetmap";
import type { Consultas } from "./datos-ejemplo";
import { FormularioLugar, SelectorSitio, type AccionesLocalizaciones, type LugarEditable } from "./editor-lugar";

const PERMISO: Record<EstadoPermiso, { texto: string; Icono: typeof CheckCircle2; clase: string }> = {
  concedido: { texto: "Permiso concedido", Icono: CheckCircle2, clase: "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300" },
  solicitado: { texto: "Permiso solicitado", Icono: Clock3, clase: "bg-amber-500/14 text-amber-700 dark:text-amber-300" },
  pendiente: { texto: "Permiso sin pedir", Icono: XCircle, clase: "bg-red-500/12 text-red-700 dark:text-red-300" },
};

/** Un sitio real guardado con su punto en el mapa, si se ha encontrado la dirección. */
export type LugarGuardado = LugarEditable & { punto?: { latitude: number; longitude: number } };

/** Lo que tiene un proyecto guardado y no un ejemplo: sus sitios reales y las acciones para cambiarlos. */
export interface LocalizacionesEditables {
  lugares: LugarGuardado[];
  acciones: AccionesLocalizaciones;
}

/**
 * Cada localización con sus escenas, páginas, jornadas y, si se sabe, el sitio real y su permiso (RF-05).
 * En un proyecto guardado (con `editables`) se pone la dirección con su mapa (RF-09), se marca la vía
 * pública y se decide en qué sitio se rueda cada decorado; los ejemplos traen sus sitios escritos.
 */
export function ListaLocalizaciones({ consultas, editables }: { consultas: Consultas; editables?: LocalizacionesEditables }) {
  const { proyecto, jornadaDe, sitioReal, escenas } = consultas;
  return (
    <ul className="grid gap-4 xl:grid-cols-2">
      {proyecto.analisis.places.map((p, i) => {
        const real = sitioReal(p.location);
        const permiso = real ? PERMISO[real.permiso] : null;
        const jornadas = [...new Set(p.sceneIds.map(jornadaDe))].filter(Boolean).sort();
        const guardado = editables?.lugares.find((l) => l.nombre === p.location);
        const aviso = guardado
          ? permitNotice({
              isPublicRoad: guardado.viaPublica,
              scenes: escenas.filter((e) => p.sceneIds.includes(e.id)),
            })
          : null;
        return (
          <li
            key={p.location}
            className="aparecer vidrio flex flex-col gap-4 p-5"
            style={{ "--retraso": `${i * 40}ms` } as React.CSSProperties}
          >
            <div className="flex items-start gap-3">
              <span className="flex w-11 shrink-0 flex-col items-center border border-border py-1">
                <span className="etiqueta text-[10px]">Loc.</span>
                <span className="titular text-[1.2rem] leading-none">{String(i + 1).padStart(2, "0")}</span>
              </span>
              <div className="min-w-0 flex-1">
                <h2 className="titular text-[15px] uppercase">{p.location}</h2>
                {real && (
                  <p className="text-[13.5px] text-muted-foreground">
                    {real.lugar} · {real.zona}
                  </p>
                )}
                {guardado?.direccion && (
                  <p className="flex items-center gap-1 text-[13.5px] text-muted-foreground">
                    <MapPin aria-hidden className="size-3.5 shrink-0" /> {guardado.direccion}
                  </p>
                )}
              </div>
              {permiso && (
                <span className={`inline-flex shrink-0 items-center gap-1 rounded-none px-2 py-1 font-mono text-[11px] uppercase tracking-wide ${permiso.clase}`}>
                  <permiso.Icono aria-hidden className="size-3.5" />
                  {permiso.texto}
                </span>
              )}
            </div>

            {aviso && <AvisoPermiso tipo={aviso} />}

            {guardado?.punto && (
              <div className="flex flex-col gap-1">
                <iframe
                  title={`Mapa de ${p.location}`}
                  src={mapaIncrustado(guardado.punto)}
                  loading="lazy"
                  className="h-48 w-full border border-border"
                />
                <a
                  href={enlaceMapa(guardado.punto)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 self-end text-[12px] text-muted-foreground hover:text-foreground"
                >
                  Abrir en OpenStreetMap <ExternalLink aria-hidden className="size-3" />
                </a>
              </div>
            )}

            <dl className="grid grid-cols-3 gap-2 text-center">
              <div className="superficie px-2 py-2.5">
                <dt className="etiqueta">Escenas</dt>
                <dd className="titular text-[1.1rem]">{p.sceneIds.length}</dd>
              </div>
              <div className="superficie px-2 py-2.5">
                <dt className="etiqueta">Páginas</dt>
                <dd className="titular text-[1.1rem]">{paginas(p.dayEighths + p.nightEighths).replace(" pág.", "")}</dd>
              </div>
              <div className="superficie px-2 py-2.5">
                <dt className="etiqueta">Jornadas</dt>
                <dd className="titular text-[1.1rem]">{jornadas.join(" y ") || "—"}</dd>
              </div>
            </dl>

            <div className="flex flex-wrap gap-2 text-[12.5px]">
              {p.dayEighths > 0 && (
                <span className="inline-flex items-center gap-1 rounded-none bg-[var(--dia-fondo)] px-2.5 py-1 font-semibold text-[var(--dia)]">
                  <Sun aria-hidden className="size-3.5" /> {paginas(p.dayEighths)} de día
                </span>
              )}
              {p.nightEighths > 0 && (
                <span className="inline-flex items-center gap-1 rounded-none bg-[var(--noche-fondo)] px-2.5 py-1 font-semibold text-[var(--noche)]">
                  <Moon aria-hidden className="size-3.5" /> {paginas(p.nightEighths)} de noche
                </span>
              )}
              <span className="rounded-none border border-border px-2.5 py-1 text-muted-foreground">
                Estimado: {dias(p.estimatedDays)} de rodaje
              </span>
            </div>

            <div className="flex flex-col gap-1">
              <p className="text-[12px] font-bold uppercase tracking-wide text-muted-foreground">Decorados del guion</p>
              {guardado && editables ? (
                <ul className="flex flex-col gap-1.5">
                  {guardado.decorados.map((d) => (
                    <SelectorSitio
                      key={d.id}
                      decorado={d}
                      actual={guardado.id}
                      lugares={editables.lugares}
                      mover={editables.acciones.mover}
                    />
                  ))}
                </ul>
              ) : (
                <ul className="flex flex-wrap gap-1.5">
                  {p.sets.map((s) => (
                    <li key={s} className="rounded-none bg-[var(--vidrio-fondo)] px-2 py-1 text-[12.5px] font-medium">
                      {s}
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {guardado && editables && <FormularioLugar lugar={guardado} guardar={editables.acciones.guardar} />}

            {real && <p className="border-t border-border pt-3 text-[13.5px] leading-relaxed">{real.notas}</p>}
          </li>
        );
      })}
    </ul>
  );
}

/** RF-05: la app avisa del permiso; tramitarlo queda fuera de alcance. */
function AvisoPermiso({ tipo }: { tipo: "permiso" | "revisar" }) {
  return (
    <p
      role="note"
      className="flex items-start gap-2 bg-amber-500/14 px-3 py-2 text-[13px] leading-snug text-amber-800 dark:text-amber-200"
    >
      <AlertTriangle aria-hidden className="mt-0.5 size-4 shrink-0" />
      {tipo === "permiso"
        ? "Exterior en la vía pública: puede necesitar permiso de rodaje del ayuntamiento. Pídelo con tiempo."
        : "Parece un exterior en la vía pública. Si lo es, márcalo: puede necesitar permiso del ayuntamiento."}
    </p>
  );
}
