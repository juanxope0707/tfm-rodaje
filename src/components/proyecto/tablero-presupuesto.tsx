"use client";

import { Check, RotateCcw } from "lucide-react";
import type { LineaPresupuesto } from "@/content/ejemplos/tipos";
import { consultas } from "./datos-ejemplo";
import { useConseguidas, useGuardado } from "./guardado-local";

type Cambios = Record<string, { cantidad?: number; precio?: number }>;
const SIN_CAMBIOS: Cambios = {};

const EUROS = new Intl.NumberFormat("es-ES", { style: "currency", currency: "EUR", maximumFractionDigits: 0 });
const COLORES = ["#0090ff", "#e5484d", "#30a46c", "#8e4ec6", "#12a594", "#f76b15", "#f59e0b", "#e93d82", "#a18072", "#64748b"];

const CAMPO =
  "h-8 w-full rounded-[8px] border border-transparent bg-transparent px-2 text-right tabular-nums outline-none transition hover:border-border focus:border-[var(--marca)] focus:bg-[var(--vidrio-fondo)]";

/** Presupuesto por capítulos. Cantidades y precios se pueden cambiar y se guardan en el navegador. */
export function TableroPresupuesto({ slug }: { slug: string }) {
  const { proyecto } = consultas(slug);
  const { capitulos: CAPITULOS, imprevistos: IMPREVISTOS } = proyecto.presupuesto;
  const NECESIDADES = proyecto.necesidades;
  const [cambios, guardar] = useGuardado<Cambios>(`${slug}:presupuesto`, SIN_CAMBIOS);
  const [conseguida] = useConseguidas(slug);

  const valor = (l: LineaPresupuesto) => ({
    cantidad: cambios[l.id]?.cantidad ?? l.cantidad,
    precio: cambios[l.id]?.precio ?? l.precio,
  });
  const totalLinea = (l: LineaPresupuesto) => {
    const v = valor(l);
    return v.cantidad * v.precio;
  };
  const necesidadDe = (l: LineaPresupuesto) => NECESIDADES.find((n) => `${n.escenaId}|${n.texto}` === l.necesidad);

  const capitulos = CAPITULOS.map((c, i) => ({
    ...c,
    color: COLORES[i % COLORES.length],
    total: c.lineas.reduce((t, l) => t + totalLinea(l), 0),
  }));
  const subtotal = capitulos.reduce((t, c) => t + c.total, 0);
  const imprevistos = Math.round(subtotal * IMPREVISTOS);
  const total = subtotal + imprevistos;
  const conseguido = CAPITULOS.flatMap((c) => c.lineas)
    .filter((l) => {
      const n = necesidadDe(l);
      return n && conseguida(n);
    })
    .reduce((t, l) => t + totalLinea(l), 0);

  function cambiar(id: string, campo: "cantidad" | "precio", texto: string) {
    const numero = Math.max(0, Number(texto.replace(",", ".")) || 0);
    guardar({ ...cambios, [id]: { ...cambios[id], [campo]: numero } });
  }

  const cifras = [
    { etiqueta: "Total con imprevistos", valor: EUROS.format(total), destacada: true },
    { etiqueta: `Imprevistos (${IMPREVISTOS * 100} %)`, valor: EUROS.format(imprevistos) },
    { etiqueta: "Coste por jornada", valor: EUROS.format(Math.round(total / proyecto.analisis.schedule.length)) },
    { etiqueta: "Ya conseguido del desglose", valor: EUROS.format(conseguido) },
  ];

  return (
    <div className="flex flex-col gap-5">
      <dl className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {cifras.map((c) => (
          <div key={c.etiqueta} className={`aparecer flex flex-col gap-0.5 px-4 py-3.5 ${c.destacada ? "vidrio-acento" : "superficie"}`}>
            <dt className={`order-2 text-[12.5px] ${c.destacada ? "text-[#ffffff]/85" : "text-muted-foreground"}`}>{c.etiqueta}</dt>
            <dd className="titular order-1 text-[1.45rem]">{c.valor}</dd>
          </div>
        ))}
      </dl>

      <section aria-labelledby="reparto-gasto" className="aparecer vidrio flex flex-col gap-3 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="reparto-gasto" className="titular text-[1.05rem]">
            En qué se va el dinero
          </h2>
          {Object.keys(cambios).length > 0 && (
            <button
              type="button"
              onClick={() => guardar(SIN_CAMBIOS)}
              className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-muted-foreground hover:text-foreground"
            >
              <RotateCcw aria-hidden className="size-3.5" /> Volver a los precios orientativos
            </button>
          )}
        </div>
        <div className="flex h-4 overflow-hidden rounded-full" aria-hidden>
          {capitulos.map((c) => (
            <span key={c.numero} title={`${c.nombre}: ${EUROS.format(c.total)}`} style={{ width: `${(c.total / subtotal) * 100}%`, background: c.color }} />
          ))}
        </div>
        <ul className="grid gap-x-6 gap-y-1.5 text-[13px] sm:grid-cols-2 xl:grid-cols-3">
          {capitulos.map((c) => (
            <li key={c.numero} className="flex items-center gap-2">
              <span aria-hidden className="size-2.5 shrink-0 rounded-full" style={{ background: c.color }} />
              <span className="min-w-0 flex-1 truncate">
                {c.numero}. {c.nombre}
              </span>
              <span className="font-semibold tabular-nums">{EUROS.format(c.total)}</span>
              <span className="w-10 text-right text-muted-foreground tabular-nums">{Math.round((c.total / subtotal) * 100)} %</span>
            </li>
          ))}
        </ul>
      </section>

      {capitulos.map((c) => (
        <section key={c.numero} aria-labelledby={`cap-${c.numero}`} className="aparecer vidrio overflow-hidden">
          <div className="flex items-center gap-3 border-b border-border px-5 py-3">
            <span aria-hidden className="h-5 w-1.5 rounded-full" style={{ background: c.color }} />
            <h2 id={`cap-${c.numero}`} className="titular flex-1 text-[15px]">
              {String(c.numero).padStart(2, "0")} · {c.nombre}
            </h2>
            <span className="titular text-[15px] tabular-nums">{EUROS.format(c.total)}</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-[13.5px]">
              <thead className="text-[11.5px] uppercase tracking-wide text-muted-foreground">
                <tr>
                  <th className="px-5 py-2 text-left font-semibold">Concepto</th>
                  <th className="w-24 px-2 py-2 text-right font-semibold">Cantidad</th>
                  <th className="w-24 px-2 py-2 text-left font-semibold">Unidad</th>
                  <th className="w-28 px-2 py-2 text-right font-semibold">Precio</th>
                  <th className="w-28 px-5 py-2 text-right font-semibold">Total</th>
                </tr>
              </thead>
              <tbody>
                {c.lineas.map((l) => {
                  const v = valor(l);
                  const n = necesidadDe(l);
                  const tenemos = n ? conseguida(n) : false;
                  return (
                    <tr key={l.id} className="border-t border-border">
                      <td className="px-5 py-1.5">
                        <span className="flex items-center gap-2">
                          {n && (
                            <span
                              title={tenemos ? "Conseguido (marcado en el desglose)" : "Sin conseguir todavía"}
                              className={`grid size-4 shrink-0 place-items-center rounded-[4px] border-2 ${
                                tenemos ? "border-emerald-500 bg-emerald-500 text-[#ffffff]" : "border-[color-mix(in_oklab,var(--foreground)_25%,transparent)]"
                              }`}
                            >
                              {tenemos && <Check aria-hidden className="size-2.5" strokeWidth={4} />}
                            </span>
                          )}
                          <span className="font-medium">{l.concepto}</span>
                        </span>
                        {l.origen && <span className="block text-[12px] text-muted-foreground">{l.origen}</span>}
                      </td>
                      <td className="px-2 py-1.5">
                        <input
                          aria-label={`Cantidad de ${l.concepto}`}
                          inputMode="decimal"
                          value={v.cantidad}
                          onChange={(e) => cambiar(l.id, "cantidad", e.target.value)}
                          className={CAMPO}
                        />
                      </td>
                      <td className="px-2 py-1.5 text-muted-foreground">{l.unidad}</td>
                      <td className="px-2 py-1.5">
                        <input
                          aria-label={`Precio de ${l.concepto} en euros`}
                          inputMode="decimal"
                          value={v.precio}
                          onChange={(e) => cambiar(l.id, "precio", e.target.value)}
                          className={CAMPO}
                        />
                      </td>
                      <td className="px-5 py-1.5 text-right font-semibold tabular-nums">{EUROS.format(v.cantidad * v.precio)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      ))}

      <div className="aparecer vidrio flex flex-col gap-1.5 p-5 text-[14px]">
        <p className="flex justify-between">
          <span>Suma de capítulos</span>
          <span className="tabular-nums">{EUROS.format(subtotal)}</span>
        </p>
        <p className="flex justify-between text-muted-foreground">
          <span>Imprevistos ({IMPREVISTOS * 100} %)</span>
          <span className="tabular-nums">{EUROS.format(imprevistos)}</span>
        </p>
        <p className="titular mt-1 flex justify-between border-t border-border pt-2 text-[1.15rem]">
          <span>Total del presupuesto</span>
          <span className="tabular-nums">{EUROS.format(total)}</span>
        </p>
      </div>
    </div>
  );
}
