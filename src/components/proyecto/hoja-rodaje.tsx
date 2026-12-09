"use client";

import { Link2, Printer } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { paginas } from "@/components/chips";
import { DEPARTAMENTOS, type Departamento, type ProyectoEjemplo } from "@/content/ejemplos/tipos";
import { consultasDe, fechaDe, horaMas } from "./datos-ejemplo";

const TODOS = "todos";

/** Hoja de rodaje de una jornada. "Ver como" la recorta a lo que necesita cada intérprete. */
export function HojaRodaje({ proyecto: espacio }: { proyecto: ProyectoEjemplo }) {
  const { proyecto, citacionDe, horarioDe, necesidadesDe, numeroReparto, repartoDe, sitioReal } = useMemo(
    () => consultasDe(espacio),
    [espacio],
  );
  const { analisis: DEMO, equipo: EQUIPO, jornadas: JORNADAS, reparto: REPARTO } = proyecto;
  const params = useSearchParams();
  const pedida = Number(params.get("jornada"));
  const [numero, setNumero] = useState(DEMO.schedule.some((d) => d.number === pedida) ? pedida : 1);
  const [quien, setQuien] = useState<string>(TODOS);
  const [aviso, setAviso] = useState(false);

  const dia = DEMO.schedule.find((d) => d.number === numero)!;
  const datos = JORNADAS.find((j) => j.numero === numero)!;
  const horario = horarioDe(numero);
  const reparto = REPARTO.filter((r) => horario.some((f) => f.tipo === "escena" && repartoDe(f.escena.id).includes(r.personaje)));
  const persona = REPARTO.find((r) => r.personaje === quien);
  const filas = persona
    ? horario.filter((f) => f.tipo === "pausa" || repartoDe(f.escena.id).includes(persona.personaje))
    : horario;
  const citacion = persona ? citacionDe(numero, persona.personaje) : datos.citacion;

  const necesidades = dia.sceneIds.flatMap(necesidadesDe);
  const porDepartamento = (Object.keys(DEPARTAMENTOS) as Departamento[])
    .map((d) => ({ d, items: necesidades.filter((n) => n.departamento === d) }))
    .filter((g) => g.items.length);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-3 print:hidden">
        <div role="tablist" aria-label="Jornada" className="carril">
          {DEMO.schedule.map((d) => (
            <button
              key={d.number}
              type="button"
              role="tab"
              aria-selected={d.number === numero}
              onClick={() => setNumero(d.number)}
              className="pestana"
            >
              Jornada {d.number}
            </button>
          ))}
        </div>
        <label className="inline-flex items-center gap-2 text-[13.5px]">
          Ver como
          <select
            value={quien}
            onChange={(e) => setQuien(e.target.value)}
            className="h-9 rounded-none border border-border bg-[var(--vidrio-fondo)] px-3 text-[13.5px] font-medium"
          >
            <option value={TODOS}>Todo el equipo</option>
            {REPARTO.filter((r) => !r.soloVoz).map((r) => (
              <option key={r.personaje} value={r.personaje}>
                {r.nombre} ({r.personaje})
              </option>
            ))}
          </select>
        </label>
        <div className="ml-auto flex gap-2">
          <button
            type="button"
            onClick={() => setAviso(true)}
            className="inline-flex h-9 items-center gap-1.5 rounded-none border border-border px-3.5 text-[13px] font-semibold hover:bg-[var(--vidrio-hover)]"
          >
            <Link2 aria-hidden className="size-4" /> Enlace para {persona ? persona.nombre.split(" ")[0] : "el equipo"}
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="boton-marca inline-flex h-9 items-center gap-1.5 rounded-none px-4 text-[13px] font-semibold"
          >
            <Printer aria-hidden className="size-4" /> Imprimir o PDF
          </button>
        </div>
      </div>
      {aviso && (
        <p role="status" className="rounded-none bg-[var(--vidrio-fondo)] px-4 py-2.5 text-[13px] print:hidden">
          En un proyecto real se crea un enlace privado que caduca tras el rodaje, para abrir la hoja en el móvil sin cuenta (ADR-006).
        </p>
      )}

      <article className="aparecer mx-auto w-full max-w-[860px] rounded-none bg-white text-[13px] text-[#0b1a2e] shadow-[0_20px_50px_-30px_rgb(0_0_0/0.55)]">
        <header className="grid gap-4 border-b-2 border-[#0b1a2e] p-6 md:grid-cols-[1fr_auto_1fr]">
          <div className="flex flex-col gap-0.5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#64748b]">Hoja de rodaje</p>
            <p className="text-[20px] font-bold leading-tight">{DEMO.title}</p>
            <p className="first-letter:uppercase text-[#475569]">{fechaDe(datos.fecha)}</p>
          </div>
          <div className="flex flex-col items-center justify-center rounded-none bg-[#0b1a2e] px-6 py-3 text-[#ffffff]">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-300">
              {persona ? `Citación de ${persona.nombre.split(" ")[0]}` : "Citación general"}
            </p>
            <p className="text-[30px] font-bold leading-none">{citacion}</p>
            <p className="mt-1 text-[11.5px] text-slate-300">
              Jornada {numero} de {DEMO.schedule.length}
            </p>
          </div>
          <dl className="grid grid-cols-2 content-center gap-x-4 gap-y-1 md:justify-self-end">
            <dt className="text-[#64748b]">Primer plano</dt>
            <dd className="font-semibold">{datos.inicio}</dd>
            <dt className="text-[#64748b]">Amanecer</dt>
            <dd className="font-semibold">{datos.amanecer}</dd>
            <dt className="text-[#64748b]">Atardecer</dt>
            <dd className="font-semibold">{datos.atardecer}</dd>
            {datos.bajamar && (
              <>
                <dt className="text-[#64748b]">Bajamar</dt>
                <dd className="font-semibold">{datos.bajamar}</dd>
              </>
            )}
            <dt className="text-[#64748b]">Dirección</dt>
            <dd className="font-semibold">{EQUIPO[0].nombre}</dd>
          </dl>
        </header>

        <section className="border-b border-[#e2e8f0] p-6">
          <h2 className="mb-3 text-[12px] font-bold uppercase tracking-wider text-[#64748b]">Horario</h2>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-left">
              <thead className="text-[11px] uppercase tracking-wide text-[#64748b]">
                <tr className="border-b border-[#e2e8f0]">
                  <th className="py-1.5 pr-3 font-semibold">Hora</th>
                  <th className="py-1.5 pr-3 font-semibold">Esc.</th>
                  <th className="py-1.5 pr-3 font-semibold">Decorado</th>
                  <th className="py-1.5 pr-3 font-semibold">Pág.</th>
                  <th className="py-1.5 font-semibold">Reparto</th>
                </tr>
              </thead>
              <tbody>
                {filas.map((f) =>
                  f.tipo === "pausa" ? (
                    <tr key={`${f.hora}-${f.texto}`} className="border-b border-[#f1f5f9] bg-[#f8fafc] text-[#475569]">
                      <td className="py-1.5 pr-3 font-semibold">{f.hora}</td>
                      <td colSpan={4} className="py-1.5 italic">
                        {f.texto}
                        {f.minutos ? ` (${f.minutos} min)` : ""}
                      </td>
                    </tr>
                  ) : (
                    <tr key={f.escena.id} className="border-b border-[#f1f5f9] align-top">
                      <td className="py-2 pr-3 font-bold">{f.hora}</td>
                      <td className="py-2 pr-3 font-bold">{f.escena.order}</td>
                      <td className="py-2 pr-3">
                        <span className="block font-semibold uppercase">
                          {f.escena.intExt}. {f.escena.setName} · {f.escena.timeOfDay === "NOCHE" ? "NOCHE" : "DÍA"}
                        </span>
                        <span className="block text-[12px] text-[#64748b]">{f.escena.synopsis}</span>
                      </td>
                      <td className="py-2 pr-3">{paginas(f.escena.eighths).replace(" pág.", "")}</td>
                      <td className="py-2">{repartoDe(f.escena.id).map((c) => numeroReparto(c)).join(", ") || "—"}</td>
                    </tr>
                  ),
                )}
              </tbody>
            </table>
          </div>
        </section>

        <div className="grid md:grid-cols-2">
          <section className="border-b border-[#e2e8f0] p-6 md:border-r">
            <h2 className="mb-3 text-[12px] font-bold uppercase tracking-wider text-[#64748b]">Reparto</h2>
            <table className="w-full text-left">
              <thead className="text-[11px] uppercase tracking-wide text-[#64748b]">
                <tr>
                  <th className="pb-1.5 font-semibold">Nº</th>
                  <th className="pb-1.5 font-semibold">Intérprete</th>
                  <th className="pb-1.5 font-semibold">Citación</th>
                  <th className="pb-1.5 font-semibold">En set</th>
                </tr>
              </thead>
              <tbody>
                {reparto.map((r) => {
                  const cita = citacionDe(numero, r.personaje);
                  const resaltar = persona?.personaje === r.personaje;
                  return (
                    <tr key={r.numero} className={resaltar ? "bg-[#fef9c3]" : ""}>
                      <td className="py-1 font-bold">{r.numero}</td>
                      <td className="py-1">
                        {r.nombre} <span className="text-[#64748b]">({r.personaje})</span>
                        {r.menor && (
                          <span className="ml-1.5 rounded-none bg-[#fee2e2] px-1 py-px text-[10.5px] font-bold uppercase text-[#b91c1c]">
                            Menor
                          </span>
                        )}
                      </td>
                      <td className="py-1 font-semibold">{cita}</td>
                      <td className="py-1">{cita ? horaMas(cita, r.preparacion) : "—"}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </section>
          <section className="border-b border-[#e2e8f0] p-6">
            <h2 className="mb-3 text-[12px] font-bold uppercase tracking-wider text-[#64748b]">Localizaciones</h2>
            <ul className="flex flex-col gap-2">
              {dia.locations.map((l) => {
                const real = sitioReal(l);
                return (
                  <li key={l}>
                    <p className="font-semibold uppercase">{l}</p>
                    {real && (
                      <p className="text-[12px] text-[#475569]">
                        {real.lugar} · {real.zona}
                      </p>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        </div>

        <section className="p-6">
          <h2 className="mb-3 text-[12px] font-bold uppercase tracking-wider text-[#64748b]">Necesidades del día</h2>
          <div className="grid gap-x-6 gap-y-3 sm:grid-cols-2 md:grid-cols-3">
            {porDepartamento.map(({ d, items }) => (
              <div key={d}>
                <p className="mb-1 text-[11.5px] font-bold uppercase" style={{ color: DEPARTAMENTOS[d].color }}>
                  {DEPARTAMENTOS[d].nombre}
                </p>
                <ul className="flex flex-col gap-0.5 text-[12.5px]">
                  {items.map((n) => (
                    <li key={n.texto}>
                      <span className="font-semibold">{DEMO.scenes.find((e) => e.id === n.escenaId)?.order}</span> · {n.texto}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>
      </article>
    </div>
  );
}
