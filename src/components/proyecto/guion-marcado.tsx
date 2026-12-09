import { Sparkles } from "lucide-react";
import { Courier_Prime } from "next/font/google";
import { DEPARTAMENTOS, type Departamento, type Necesidad } from "@/content/ejemplos/tipos";
import type { ScriptElement } from "@/domain/script";

const courier = Courier_Prime({ weight: ["400", "700"], subsets: ["latin"] });

type Marca = { inicio: number; fin: number; color: string; titulo: string };

/** Parte el texto y marca cada frase de la que sale una necesidad, con el color de su departamento. */
function marcar(texto: string, necesidades: Necesidad[]): React.ReactNode[] {
  const marcas: Marca[] = [];
  for (const n of necesidades) {
    if (!n.cita) continue;
    const inicio = texto.indexOf(n.cita);
    if (inicio < 0) continue;
    const fin = inicio + n.cita.length;
    if (marcas.some((m) => inicio < m.fin && fin > m.inicio)) continue;
    marcas.push({ inicio, fin, color: DEPARTAMENTOS[n.departamento].color, titulo: `${DEPARTAMENTOS[n.departamento].nombre}: ${n.texto}` });
  }
  marcas.sort((a, b) => a.inicio - b.inicio);
  const trozos: React.ReactNode[] = [];
  let cursor = 0;
  for (const m of marcas) {
    if (m.inicio > cursor) trozos.push(texto.slice(cursor, m.inicio));
    trozos.push(
      <mark
        key={m.inicio}
        title={m.titulo}
        className="rounded-none px-0.5 text-inherit"
        style={{ background: `${m.color}2e`, boxShadow: `inset 0 -2px 0 ${m.color}` }}
      >
        {texto.slice(m.inicio, m.fin)}
      </mark>,
    );
    cursor = m.fin;
  }
  if (cursor < texto.length) trozos.push(texto.slice(cursor));
  return trozos;
}

export interface EscenaGuion {
  id: string;
  order: number;
  heading: string;
  elements: ScriptElement[];
}

/**
 * El guion maquetado como en papel, con cada frase de la que sale una necesidad subrayada con el
 * color de su departamento. Lo usan igual los ejemplos y los proyectos guardados.
 */
export function GuionMarcado({
  titulo,
  autor,
  escenas,
  necesidades,
}: {
  titulo: string;
  autor?: string;
  escenas: EscenaGuion[];
  necesidades: Necesidad[];
}) {
  const usados = new Set(necesidades.filter((n) => n.cita).map((n) => n.departamento));
  const deEscena = (id: string) => necesidades.filter((n) => n.escenaId === id);

  return (
    <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_240px]">
      <article
        aria-label="Guion con el desglose marcado"
        className={`${courier.className} aparecer mx-auto w-full max-w-[720px] rounded-none bg-white px-6 py-10 text-[14.5px] leading-[1.55] text-[#111] shadow-[0_20px_50px_-30px_rgb(0_0_0/0.55)] md:px-16`}
      >
        <header className="mb-12 text-center">
          <p className="text-[17px] font-bold uppercase">{titulo}</p>
          {autor && (
            <>
              <p className="mt-3">escrito por</p>
              <p>{autor}</p>
            </>
          )}
        </header>
        {escenas.map((s) => (
          <section key={s.id} id={s.id} className="mb-7 scroll-mt-24">
            <h2 className="relative mb-3 font-bold uppercase">
              <span className="absolute -left-10 hidden text-[#888] md:inline">{s.order}</span>
              {s.heading}
            </h2>
            {s.elements.map((el, i) => {
              if (el.kind === "action") {
                return (
                  <p key={i} className="mb-3 whitespace-pre-line">
                    {marcar(el.text, deEscena(s.id))}
                  </p>
                );
              }
              if (el.kind === "character") {
                return (
                  <p key={i} className="mt-3 pl-[38%] uppercase">
                    <span style={{ boxShadow: `inset 0 -2px 0 ${DEPARTAMENTOS.reparto.color}` }}>{el.text}</span>
                  </p>
                );
              }
              if (el.kind === "parenthetical") return <p key={i} className="pl-[30%]">{el.text}</p>;
              if (el.kind === "dialogue") return <p key={i} className="mb-3 px-[18%]">{el.text}</p>;
              return (
                <p key={i} className="my-4 text-right uppercase">
                  {el.text}
                </p>
              );
            })}
          </section>
        ))}
      </article>

      <aside className="flex flex-col gap-3 xl:sticky xl:top-24 xl:self-start">
        <div className="superficie flex flex-col gap-2.5 p-4">
          <p className="titular text-[14px]">Colores del desglose</p>
          <ul className="flex flex-col gap-1.5 text-[13px]">
            {(Object.keys(DEPARTAMENTOS) as Departamento[])
              .filter((d) => d === "reparto" || usados.has(d))
              .map((d) => (
                <li key={d} className="flex items-center gap-2">
                  <span aria-hidden className="h-3 w-5 rounded-none" style={{ background: DEPARTAMENTOS[d].color }} />
                  {DEPARTAMENTOS[d].nombre}
                </li>
              ))}
          </ul>
        </div>
        <p className="flex items-start gap-2 px-1 text-[12.5px] text-muted-foreground">
          <Sparkles aria-hidden className="mt-0.5 size-3.5 shrink-0 text-[var(--marca)]" />
          {usados.size > 0
            ? "La IA lee el guion y marca cada frase de la que sale una necesidad. Pasa el ratón por encima para verla."
            : "De momento solo está marcado el reparto. Cuando la IA lea el guion, cada frase de la que salga una necesidad se subrayará con el color de su departamento."}
        </p>
      </aside>
    </div>
  );
}
