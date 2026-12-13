"use client";

import { Check, ClipboardList, Lightbulb, Plus, RotateCcw, Sparkles, Trash2, X } from "lucide-react";
import { startTransition, useActionState, useMemo, useOptimistic, useState } from "react";
import { NEED_CATEGORIES } from "@/application/necesidades";
import { ChipLuz, paginas } from "@/components/chips";
import { DEPARTAMENTOS, type Departamento, type Necesidad, type ProyectoEjemplo } from "@/content/ejemplos/tipos";
import { needsByCategory, needsByDay, needsByLocation, needsProgress, type NeedGroup } from "@/domain/needs";
import type { SuggestedNeed } from "@/domain/suggested-needs";
import { colorTira, consultasDe } from "./datos-ejemplo";
import { useConseguidas } from "./guardado-local";
import { DEPARTAMENTO_DE, NOMBRE_CATEGORIA } from "./proyecto-guardado";

const ORDEN = Object.keys(DEPARTAMENTOS) as Departamento[];

const VISTAS = [
  { id: "escena", texto: "Por escena" },
  { id: "departamento", texto: "Por departamento" },
  { id: "localizacion", texto: "Por localización" },
  { id: "jornada", texto: "Por jornada" },
] as const;
type Vista = (typeof VISTAS)[number]["id"];

/** Acciones de servidor de un proyecto guardado. Las pasa la página: este componente no sabe de Supabase. */
export interface AccionesDesglose {
  anadir: (anterior: { error?: string; ok?: number }, formData: FormData) => Promise<{ error?: string; ok?: number }>;
  marcar: (needId: string, conseguida: boolean) => Promise<boolean>;
  borrar: (needId: string) => Promise<boolean>;
  /** RF-04: aceptar (true) o descartar (false) una sugerencia de las reglas. */
  decidir?: (sceneId: string, rule: string, aceptar: boolean) => Promise<boolean>;
  /** RF-03: la IA lee el guion guardado y añade lo que menciona, con la frase de la que sale. */
  extraerIA?: (anterior: EstadoLecturaIA, formData: FormData) => Promise<EstadoLecturaIA>;
}

export type EstadoLecturaIA = { error?: string; aviso?: string };

interface Marcas {
  conseguida: (n: Necesidad) => boolean;
  alternar: (n: Necesidad) => void;
  borrar?: (n: Necesidad) => void;
  /** Borrada hace un momento: deja de verse mientras se guarda. */
  oculta?: (n: Necesidad) => boolean;
}

/**
 * Hojas de desglose (RF-02, RF-06): por escena, con filtro por departamento, y las mismas necesidades
 * vistas por departamento, por localización y por jornada. En los ejemplos las marcas se guardan en el
 * navegador; en un proyecto guardado (con `acciones`) van a la base de datos y se pueden añadir y borrar.
 */
export function TableroDesglose({
  proyecto: espacio,
  acciones,
  sugerencias = [],
}: {
  proyecto: ProyectoEjemplo;
  acciones?: AccionesDesglose;
  /** Sugerencias de las reglas aún sin decidir (RF-04). Solo en proyectos guardados. */
  sugerencias?: readonly SuggestedNeed[];
}) {
  const editable = Boolean(acciones);
  const { proyecto, escenas, jornadaDe, numeroReparto, repartoDe } = useMemo(() => consultasDe(espacio), [espacio]);
  const [filtro, setFiltro] = useState<Departamento | null>(null);
  const [soloPendientes, setSoloPendientes] = useState(false);
  const [vista, setVista] = useState<Vista>("escena");
  const local = useConseguidas(espacio);
  const guardadas = useMarcasGuardadas(espacio, acciones);
  const marcas: Marcas = editable ? guardadas : { conseguida: local[0], alternar: local[1] };
  const { conseguida } = marcas;
  const NECESIDADES = proyecto.necesidades.filter((n) => !marcas.oculta?.(n));
  const [decididas, decidir] = useOptimistic(new Set<string>(), (s: Set<string>, clave: string) => new Set([...s, clave]));
  const decidirSugerencia = acciones?.decidir
    ? (sg: SuggestedNeed, aceptar: boolean) => {
        startTransition(async () => {
          decidir(`${sg.sceneId}|${sg.rule}`);
          await acciones.decidir?.(sg.sceneId, sg.rule, aceptar);
        });
      }
    : undefined;
  const pendientes = sugerencias.filter(
    (sg) => !decididas.has(`${sg.sceneId}|${sg.rule}`) && (!filtro || DEPARTAMENTO_DE[sg.category] === filtro),
  );

  const visibles = NECESIDADES.filter(
    (n) => (!filtro || n.departamento === filtro) && (!soloPendientes || !conseguida(n)),
  );
  const { obtained: hechas, total } = needsProgress(NECESIDADES.map((n) => agrupable(n, conseguida)));

  return (
    <div className="flex flex-col gap-4">
      {acciones?.extraerIA && <LecturaIA extraer={acciones.extraerIA} />}
      {NECESIDADES.length === 0 ? (
        <SinNecesidades editable={editable} />
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filtrar por departamento">
            <button
              type="button"
              onClick={() => setFiltro(null)}
              aria-pressed={filtro === null}
              className={`h-8 rounded-none px-3 text-[13px] font-semibold transition-colors ${
                filtro === null ? "boton-marca" : "border border-border hover:bg-[var(--vidrio-hover)]"
              }`}
            >
              Todos
            </button>
            {ORDEN.filter((d) => d !== "reparto").map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setFiltro(filtro === d ? null : d)}
                aria-pressed={filtro === d}
                className={`inline-flex h-8 items-center gap-1.5 rounded-none border px-3 text-[13px] font-medium transition-colors ${
                  filtro === d ? "border-transparent text-[#ffffff]" : "border-border hover:bg-[var(--vidrio-hover)]"
                }`}
                style={filtro === d ? { background: DEPARTAMENTOS[d].color } : undefined}
              >
                {filtro !== d && <span aria-hidden className="size-2 rounded-none" style={{ background: DEPARTAMENTOS[d].color }} />}
                {DEPARTAMENTOS[d].nombre}
              </button>
            ))}
            <label className="ml-auto inline-flex cursor-pointer items-center gap-2 text-[13px] text-muted-foreground">
              <input
                type="checkbox"
                checked={soloPendientes}
                onChange={(e) => setSoloPendientes(e.target.checked)}
                className="size-4 accent-[var(--marca)]"
              />
              Solo lo que falta
            </label>
          </div>

          <div className="superficie flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
            <span className="titular text-[14px]">
              {hechas} de {total} necesidades conseguidas
            </span>
            <span
              role="progressbar"
              aria-label="Necesidades conseguidas"
              aria-valuemin={0}
              aria-valuemax={total}
              aria-valuenow={hechas}
              className="h-2 min-w-40 flex-1 overflow-hidden rounded-none bg-[color-mix(in_oklab,var(--foreground)_9%,transparent)]"
            >
              <span className="block h-full rounded-none bg-emerald-500 transition-[width]" style={{ width: `${(hechas / total) * 100}%` }} />
            </span>
            {!editable && (
              <button
                type="button"
                onClick={local[2]}
                className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-muted-foreground hover:text-foreground"
              >
                <RotateCcw aria-hidden className="size-3.5" /> Deshacer mis marcas
              </button>
            )}
          </div>

          <div className="carril flex w-full" role="tablist" aria-label="Cómo ver las necesidades">
            {VISTAS.map((v) => (
              <button
                key={v.id}
                type="button"
                role="tab"
                aria-selected={vista === v.id}
                onClick={() => setVista(v.id)}
                className={`titular h-10 shrink-0 px-3.5 text-[14px] transition-colors ${
                  vista === v.id
                    ? "text-foreground shadow-[inset_0_-2px_0_var(--rec)]"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {v.texto}
              </button>
            ))}
          </div>
        </>
      )}

      {vista !== "escena" && NECESIDADES.length > 0 ? (
        <VistaAgrupada
          vista={vista}
          necesidades={visibles}
          marcas={marcas}
          escenas={escenas}
          schedule={proyecto.analisis.schedule}
        />
      ) : (
        <ol className="flex flex-col gap-3">
          {escenas.map((e) => {
            const suyas = visibles.filter((n) => n.escenaId === e.id);
            const sugeridas = decidirSugerencia ? pendientes.filter((sg) => sg.sceneId === e.id) : [];
            const mostrarReparto = !filtro || filtro === "reparto";
            if (!suyas.length && !sugeridas.length && filtro) return null;
            const grupos = ORDEN.map((d) => ({ d, items: suyas.filter((n) => n.departamento === d) })).filter(
              (g) => g.items.length,
            );
            return (
              <li key={e.id} className="aparecer superficie overflow-hidden">
                <div
                  className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-black/10 px-4 py-2.5 text-[#0b1a2e]"
                  style={{ background: colorTira(e.intExt, e.timeOfDay) }}
                >
                  <span className="titular grid size-7 place-items-center rounded-none bg-black/10 text-[13px]">{e.order}</span>
                  <h2 className="titular min-w-0 flex-1 text-[14px] uppercase">{e.heading}</h2>
                  <span className="text-[12.5px] font-semibold">{paginas(e.eighths)}</span>
                  <span className="text-[12.5px] font-semibold">Jornada {jornadaDe(e.id)}</span>
                </div>
                <div className="grid gap-x-6 gap-y-4 p-4 md:grid-cols-2 xl:grid-cols-3">
                  {mostrarReparto && (
                    <Bloque departamento="reparto">
                      {repartoDe(e.id).length ? (
                        repartoDe(e.id).map((c) => (
                          <li key={c} className="flex items-center gap-2 text-[13.5px]">
                            <span className="grid size-5 place-items-center rounded-none bg-[#e5484d] text-[11px] font-bold text-[#ffffff]">
                              {numeroReparto(c) ?? "·"}
                            </span>
                            {c}
                          </li>
                        ))
                      ) : (
                        <li className="text-[13px] text-muted-foreground">Sin diálogo: ver acción</li>
                      )}
                    </Bloque>
                  )}
                  {grupos.map(({ d, items }) => (
                    <Bloque key={d} departamento={d}>
                      {items.map((n) => (
                        <ItemNecesidad key={n.id ?? n.texto} necesidad={n} marcas={marcas} />
                      ))}
                    </Bloque>
                  ))}
                </div>
                {decidirSugerencia && sugeridas.length > 0 && (
                  <Sugerencias sugerencias={sugeridas} decidir={decidirSugerencia} />
                )}
                {acciones && <FormularioNecesidad anadir={acciones.anadir} escenaId={e.id} />}
                <div className="flex items-center gap-2 border-t border-border px-4 py-2 text-[12.5px] text-muted-foreground">
                  <ChipLuz luz={e.timeOfDay} />
                  <span className="truncate">{e.synopsis}</span>
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}

/** Forma que piden las funciones del dominio para agrupar (RF-06). */
const agrupable = (n: Necesidad, conseguida: (n: Necesidad) => boolean) => ({
  necesidad: n,
  sceneId: n.escenaId,
  category: n.departamento,
  obtained: conseguida(n),
});
type Agrupable = ReturnType<typeof agrupable>;

/**
 * Marcas de un proyecto guardado: se ven al momento (`useOptimistic`) y se guardan con una acción de
 * servidor; al volver, la página trae el estado real de la base de datos.
 */
function useMarcasGuardadas(espacio: ProyectoEjemplo, acciones?: AccionesDesglose): Marcas {
  const base = useMemo(
    () => Object.fromEntries(espacio.necesidades.map((n) => [n.id ?? "", n.estado === "conseguido"])),
    [espacio.necesidades],
  );
  const [estado, aplicar] = useOptimistic(base, (m: Record<string, boolean>, c: { id: string; valor: boolean }) => ({
    ...m,
    [c.id]: c.valor,
  }));
  const [borradas, ocultar] = useOptimistic(new Set<string>(), (s: Set<string>, id: string) => new Set([...s, id]));
  return {
    conseguida: (n) => Boolean(n.id && estado[n.id]),
    oculta: (n) => Boolean(n.id && borradas.has(n.id)),
    alternar: (n) => {
      if (!n.id || !acciones) return;
      const id = n.id;
      const valor = !estado[id];
      startTransition(async () => {
        aplicar({ id, valor });
        await acciones.marcar(id, valor);
      });
    },
    borrar: (n) => {
      if (!n.id || !acciones) return;
      const id = n.id;
      startTransition(async () => {
        ocultar(id);
        await acciones.borrar(id);
      });
    },
  };
}

function ItemNecesidad({ necesidad: n, marcas, escena }: { necesidad: Necesidad; marcas: Marcas; escena?: number }) {
  const tenemos = marcas.conseguida(n);
  return (
    <li className="group flex items-start gap-2 text-[13.5px]">
      <label className="flex min-w-0 flex-1 cursor-pointer items-start gap-2">
        <input type="checkbox" checked={tenemos} onChange={() => marcas.alternar(n)} className="peer sr-only" />
        <span
          aria-hidden
          className={`mt-0.5 grid size-[18px] shrink-0 place-items-center rounded-none border-2 transition-colors peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[var(--marca)] ${
            tenemos ? "border-emerald-500 bg-emerald-500 text-[#ffffff]" : "border-[color-mix(in_oklab,var(--foreground)_30%,transparent)]"
          }`}
        >
          {tenemos && <Check className="size-3" strokeWidth={3.5} />}
        </span>
        <span
          title={n.cita ? `Del guion: "${n.cita}"` : undefined}
          className={`min-w-0 flex-1 ${tenemos ? "text-muted-foreground line-through decoration-1" : ""}`}
        >
          {n.texto}
        </span>
      </label>
      {escena !== undefined && <span className="etiqueta shrink-0 pt-0.5">Esc. {escena}</span>}
      {n.origen === "ia" && (
        <span
          title="Propuesta por la IA: el guion no lo dice, pero la escena lo pide"
          className="inline-flex shrink-0 items-center gap-1 rounded-none bg-[var(--vidrio-fondo)] px-1.5 py-0.5 text-[11px] font-semibold text-[var(--marca)]"
        >
          <Sparkles aria-hidden className="size-3" /> IA
        </span>
      )}
      {n.origen === "regla" && (
        <span
          title="Sugerida por una regla y aceptada: el guion no lo dice, pero la escena lo pide"
          className="inline-flex shrink-0 items-center gap-1 rounded-none bg-[var(--vidrio-fondo)] px-1.5 py-0.5 text-[11px] font-semibold text-muted-foreground"
        >
          <Lightbulb aria-hidden className="size-3" /> Sugerida
        </span>
      )}
      {marcas.borrar && (
        <button
          type="button"
          onClick={() => marcas.borrar?.(n)}
          aria-label={`Quitar ${n.texto}`}
          title="Quitar"
          className="grid size-6 shrink-0 place-items-center text-muted-foreground opacity-60 transition-opacity hover:text-[var(--rec)] hover:opacity-100 focus-visible:opacity-100"
        >
          <Trash2 aria-hidden className="size-3.5" />
        </button>
      )}
    </li>
  );
}

/** Las necesidades por departamento, por localización o por jornada, con cuántas hay ya (RF-06). */
function VistaAgrupada({
  vista,
  necesidades,
  marcas,
  escenas,
  schedule,
}: {
  vista: Exclude<Vista, "escena">;
  necesidades: Necesidad[];
  marcas: Marcas;
  escenas: { id: string; order: number; place: string }[];
  schedule: { number: number; sceneIds: string[]; locations: string[] }[];
}) {
  const items = necesidades.map((n) => agrupable(n, marcas.conseguida));
  const ordenDe = new Map(escenas.map((e) => [e.id, e.order]));

  let grupos: { clave: string; titulo: string; color?: string; detalle?: string; grupo: NeedGroup<unknown, Agrupable> }[];
  if (vista === "departamento") {
    grupos = needsByCategory(items, ORDEN).map((g) => ({
      clave: g.key,
      titulo: DEPARTAMENTOS[g.key as Departamento].nombre,
      color: DEPARTAMENTOS[g.key as Departamento].color,
      grupo: g,
    }));
  } else if (vista === "localizacion") {
    grupos = needsByLocation(items, escenas).map((g) => ({ clave: g.key, titulo: g.key, grupo: g }));
  } else {
    grupos = needsByDay(items, schedule).map((g) => ({
      clave: String(g.key),
      titulo: `Jornada ${g.key}`,
      detalle: schedule.find((d) => d.number === g.key)?.locations.join(" · "),
      grupo: g,
    }));
  }

  if (!grupos.length) {
    return <p className="superficie px-4 py-3 text-[13.5px] text-muted-foreground">No hay nada con este filtro.</p>;
  }

  return (
    <ul className="grid gap-3 md:grid-cols-2">
      {grupos.map(({ clave, titulo, color, detalle, grupo }) => (
        <li key={clave} className="aparecer superficie flex flex-col gap-3 p-4">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 className="titular flex items-center gap-2 text-[15px] uppercase">
                {color && <span aria-hidden className="h-3.5 w-1 shrink-0" style={{ background: color }} />}
                {titulo}
              </h2>
              {detalle && <p className="etiqueta mt-0.5 truncate">{detalle}</p>}
            </div>
            <span className="etiqueta shrink-0">
              {grupo.obtained}/{grupo.total}
            </span>
          </div>
          <ul className="flex flex-col gap-1.5">
            {grupo.items.map(({ necesidad }) => (
              <ItemNecesidad
                key={necesidad.id ?? `${necesidad.escenaId}|${necesidad.texto}`}
                necesidad={necesidad}
                marcas={marcas}
                escena={ordenDe.get(necesidad.escenaId)}
              />
            ))}
          </ul>
        </li>
      ))}
    </ul>
  );
}

/**
 * Lo que el guion no dice pero la escena pide (RF-04), con el motivo y, si sale del texto, la frase. No
 * cuenta como necesidad hasta que se añade; descartada no vuelve a salir.
 */
function Sugerencias({
  sugerencias,
  decidir,
}: {
  sugerencias: readonly SuggestedNeed[];
  decidir: (sg: SuggestedNeed, aceptar: boolean) => void;
}) {
  return (
    <div className="flex flex-col gap-2 border-t border-dashed border-border px-4 py-3">
      <p className="etiqueta flex items-center gap-1.5">
        <Lightbulb aria-hidden className="size-3.5" /> Sugerencias para esta escena
      </p>
      <ul className="flex flex-col gap-2">
        {sugerencias.map((sg) => {
          const { color } = DEPARTAMENTOS[DEPARTAMENTO_DE[sg.category]];
          return (
            <li key={sg.rule} className="flex flex-wrap items-start gap-x-3 gap-y-1.5 text-[13.5px]">
              <span aria-hidden className="mt-1 h-3.5 w-1 shrink-0" style={{ background: color }} />
              <div className="flex min-w-48 flex-1 flex-col gap-0.5">
                <p>
                  <span className="font-semibold" style={{ color }}>
                    {NOMBRE_CATEGORIA[sg.category]}
                  </span>
                  {": "}
                  {sg.description}
                </p>
                <p className="text-[12.5px] text-muted-foreground">
                  {sg.reason}
                  {sg.quote && <span className="italic"> &quot;{sg.quote}&quot;</span>}
                </p>
              </div>
              <div className="flex shrink-0 gap-1.5">
                <button
                  type="button"
                  onClick={() => decidir(sg, true)}
                  aria-label={`Añadir ${sg.description}`}
                  className="boton-marca inline-flex h-8 items-center gap-1 px-2.5 text-[12.5px] font-semibold"
                >
                  <Check aria-hidden className="size-3.5" /> Añadir
                </button>
                <button
                  type="button"
                  onClick={() => decidir(sg, false)}
                  aria-label={`Descartar ${sg.description}`}
                  className="inline-flex h-8 items-center gap-1 border border-border px-2.5 text-[12.5px] font-semibold text-muted-foreground hover:text-foreground"
                >
                  <X aria-hidden className="size-3.5" /> Descartar
                </button>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/**
 * RF-03: leer el guion con IA. Lo que propone se guarda solo si cita una frase real de su escena, y se ve
 * como una necesidad más, con la frase al pasar por encima, para quitar lo que no sirva.
 */
function LecturaIA({ extraer }: { extraer: NonNullable<AccionesDesglose["extraerIA"]> }) {
  const [estado, accion, pendiente] = useActionState(extraer, {});
  return (
    <form action={accion} className="superficie flex flex-col gap-2 px-4 py-3">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <Sparkles aria-hidden className="size-5 shrink-0 text-[var(--marca)]" />
        <div className="flex min-w-56 flex-1 flex-col gap-0.5">
          <p className="titular text-[14px]">Leer el guion con IA</p>
          <p className="text-[13px] text-muted-foreground">
            Propone el attrezzo, el vestuario, los vehículos y lo demás que menciona cada escena, con la frase de la que
            sale. Solo se guarda lo que el guion dice de verdad; revísalo y quita lo que no sirva.
          </p>
        </div>
        <button
          type="submit"
          disabled={pendiente}
          className="boton-marca inline-flex h-9 items-center gap-1.5 px-3 text-[13px] font-semibold disabled:opacity-60"
        >
          <Sparkles aria-hidden className="size-3.5" />
          {pendiente ? "Leyendo el guion…" : "Leer el guion"}
        </button>
      </div>
      {estado.error && (
        <p role="alert" className="text-[13px] text-[var(--rec)]">
          {estado.error}
        </p>
      )}
      {estado.aviso && (
        <p role="status" className="text-[13px] text-emerald-700 dark:text-emerald-400">
          {estado.aviso}
        </p>
      )}
    </form>
  );
}

/** Añadir a una escena lo que el desglose no ha sacado (RF-02). Plegado hasta que se pide. */
function FormularioNecesidad({ anadir, escenaId }: { anadir: AccionesDesglose["anadir"]; escenaId: string }) {
  const [abierto, setAbierto] = useState(false);
  const [estado, accion, pendiente] = useActionState(anadir, {});

  if (!abierto) {
    return (
      <div className="px-4 pb-3">
        <button
          type="button"
          onClick={() => setAbierto(true)}
          className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-muted-foreground hover:text-foreground"
        >
          <Plus aria-hidden className="size-3.5" /> Añadir necesidad
        </button>
      </div>
    );
  }

  const id = `necesidad-${escenaId}`;
  return (
    <form action={accion} className="flex flex-col gap-2 border-t border-border px-4 py-3">
      <input type="hidden" name="escena" value={escenaId} />
      <div className="flex flex-wrap items-end gap-2">
        <label className="flex flex-col gap-1">
          <span className="etiqueta">Departamento</span>
          <select name="categoria" defaultValue="attrezzo" className="h-9 border border-border bg-background px-2 text-[13.5px]">
            {NEED_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {NOMBRE_CATEGORIA[c]}
              </option>
            ))}
          </select>
        </label>
        <label htmlFor={id} className="flex min-w-48 flex-1 flex-col gap-1">
          <span className="etiqueta">Qué hace falta</span>
          <input
            id={id}
            name="descripcion"
            required
            maxLength={300}
            autoFocus
            placeholder="Taza de café, abrigo rojo, linterna…"
            className="h-9 border border-border bg-background px-2 text-[13.5px]"
          />
        </label>
        <button type="submit" disabled={pendiente} className="boton-marca h-9 px-3 text-[13px] font-semibold disabled:opacity-60">
          {pendiente ? "Guardando…" : "Guardar"}
        </button>
        <button
          type="button"
          onClick={() => setAbierto(false)}
          aria-label="Cerrar"
          className="grid size-9 place-items-center border border-border text-muted-foreground hover:text-foreground"
        >
          <X aria-hidden className="size-4" />
        </button>
      </div>
      {estado.error && (
        <p role="alert" className="text-[13px] text-[var(--rec)]">
          {estado.error}
        </p>
      )}
    </form>
  );
}

function Bloque({ departamento, children }: { departamento: Departamento; children: React.ReactNode }) {
  const { nombre, color } = DEPARTAMENTOS[departamento];
  return (
    <div className="flex flex-col gap-1.5">
      <p className="flex items-center gap-2 text-[11.5px] font-bold uppercase tracking-wide" style={{ color }}>
        <span aria-hidden className="h-3 w-1 rounded-none" style={{ background: color }} />
        {nombre}
      </p>
      <ul className="flex flex-col gap-1">{children}</ul>
    </div>
  );
}

/** Sin necesidades todavía: se dice qué falta en lugar de enseñar una lista vacía. */
function SinNecesidades({ editable }: { editable: boolean }) {
  return (
    <div className="superficie flex items-start gap-3 p-4 text-[13.5px]">
      <ClipboardList aria-hidden className="mt-0.5 size-5 shrink-0 text-muted-foreground" />
      <div className="flex flex-col gap-1">
        <p className="titular text-[14px]">Todavía no hay necesidades</p>
        <p className="text-muted-foreground">
          Abajo está el desglose de cada escena con lo que ya sale del guion: localización, día o noche, páginas y quién
          habla.{" "}
          {editable
            ? 'Añade en cada escena el attrezzo, el vestuario, los vehículos y lo demás que haga falta conseguir, y márcalo cuando lo tengas. O pulsa "Leer el guion" para que la IA proponga lo que menciona.'
            : "El attrezzo, el vestuario, los vehículos y lo demás aparecerán aquí cuando la IA lea el guion, y cada cosa se podrá marcar como conseguida."}
        </p>
      </div>
    </div>
  );
}
