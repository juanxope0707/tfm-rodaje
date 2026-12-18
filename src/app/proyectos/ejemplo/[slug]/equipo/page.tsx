import { paginas } from "@/components/chips";
import type { MiembroEquipo } from "@/content/ejemplos/tipos";
import { ejemploDe, tituloDe } from "../ejemplo";

// Ejemplo estático: la validación de navegación instantánea no aplica (ADR-024).
export const instant = false;

export function generateMetadata({ params }: PageProps<"/proyectos/ejemplo/[slug]/equipo">) {
  return tituloDe(params, "Reparto y equipo");
}

function iniciales(nombre: string): string {
  return nombre
    .split(" ")
    .slice(0, 2)
    .map((p) => p[0])
    .join("");
}

export default async function Equipo({ params }: PageProps<"/proyectos/ejemplo/[slug]/equipo">) {
  const { proyecto, escenas, jornadaDe, repartoDe } = await ejemploDe(params);
  const { equipo, reparto } = proyecto;
  const areas = [...new Set(equipo.map((m) => m.area))] as MiembroEquipo["area"][];
  return (
    <div className="flex flex-col gap-5">
      <section aria-labelledby="reparto" className="aparecer vidrio overflow-hidden">
        <h2 id="reparto" className="titular px-5 pb-2 pt-4 text-[1.05rem]">
          Reparto
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[620px] text-left text-[13.5px]">
            <thead className="text-[12px] uppercase tracking-wide text-muted-foreground">
              <tr className="border-b border-border">
                <th className="px-5 py-2 font-semibold">Nº</th>
                <th className="px-3 py-2 font-semibold">Personaje</th>
                <th className="px-3 py-2 font-semibold">Intérprete</th>
                <th className="px-3 py-2 font-semibold">Escenas</th>
                <th className="px-3 py-2 font-semibold">Páginas</th>
                <th className="px-3 py-2 font-semibold">Jornadas</th>
                <th className="px-5 py-2 font-semibold">Preparación</th>
              </tr>
            </thead>
            <tbody>
              {reparto.map((r) => {
                const suyas = escenas.filter((e) => repartoDe(e.id).includes(r.personaje));
                const octavos = suyas.reduce((t, e) => t + e.eighths, 0);
                const jornadas = [...new Set(suyas.map((e) => jornadaDe(e.id)))].filter(Boolean).sort();
                return (
                  <tr key={r.numero} className="border-b border-border last:border-b-0">
                    <td className="px-5 py-3">
                      <span className="grid size-7 place-items-center rounded-none bg-[#e5484d] text-[12px] font-bold text-[#ffffff]">
                        {r.numero}
                      </span>
                    </td>
                    <td className="titular px-3 py-3">{r.personaje}</td>
                    <td className="px-3 py-3">{r.nombre}</td>
                    <td className="px-3 py-3">{suyas.length}</td>
                    <td className="px-3 py-3">{paginas(octavos)}</td>
                    <td className="px-3 py-3">{jornadas.join(" y ")}</td>
                    <td className="px-5 py-3 text-muted-foreground">{r.preparacion} min</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <section aria-labelledby="equipo" className="aparecer flex flex-col gap-3" style={{ "--retraso": "60ms" } as React.CSSProperties}>
        <h2 id="equipo" className="titular text-[1.05rem]">
          Equipo técnico
        </h2>
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {areas.map((area) => (
            <div key={area} className="superficie flex flex-col gap-2.5 p-4">
              <p className="text-[12px] font-bold uppercase tracking-wide text-muted-foreground">{area}</p>
              <ul className="flex flex-col gap-2">
                {equipo.filter((m) => m.area === area).map((m) => (
                  <li key={m.nombre} className="flex items-center gap-3">
                    <span
                      aria-hidden
                      className="grid size-9 shrink-0 place-items-center rounded-none text-[12.5px] font-bold text-[#ffffff]"
                      style={{ backgroundImage: "var(--degradado-marca)" }}
                    >
                      {iniciales(m.nombre)}
                    </span>
                    <span className="flex flex-col">
                      <span className="text-[14px] font-semibold">{m.nombre}</span>
                      <span className="text-[12.5px] text-muted-foreground">{m.puesto}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
