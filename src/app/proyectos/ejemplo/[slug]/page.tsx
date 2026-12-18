import { AlertTriangle, ArrowRight, Clock, MapPin, Sparkles } from "lucide-react";
import Link from "next/link";
import { dias, paginas } from "@/components/chips";
import { fechaDe } from "@/components/proyecto/datos-ejemplo";
import { rutaEjemplo } from "@/content/ejemplos";
import { DEPARTAMENTOS, type Departamento } from "@/content/ejemplos/tipos";
import { ejemploDe, tituloDe } from "./ejemplo";

// Ejemplo estático: la validación de navegación instantánea no aplica (ADR-024).
export const instant = false;

export function generateMetadata({ params }: PageProps<"/proyectos/ejemplo/[slug]">) {
  return tituloDe(params, "Resumen");
}

export default async function Resumen({ params }: PageProps<"/proyectos/ejemplo/[slug]">) {
  const { proyecto } = await ejemploDe(params);
  const { analisis: DEMO, avisosGuion: AVISOS_GUION, jornadas: JORNADAS, necesidades: NECESIDADES, sitios: SITIOS } = proyecto;
  const BASE = rutaEjemplo(proyecto.slug);
  const conseguidas = NECESIDADES.filter((n) => n.estado === "conseguido").length;
  const sugeridas = NECESIDADES.filter((n) => n.origen === "ia").length;
  const cifras = [
    { valor: paginas(DEMO.totalEighths).replace(" pág.", ""), etiqueta: "páginas" },
    { valor: String(DEMO.scenes.length), etiqueta: "escenas" },
    { valor: String(DEMO.places.length), etiqueta: "localizaciones" },
    { valor: dias(DEMO.schedule.length).split(" ")[0], etiqueta: "jornadas" },
    { valor: `${conseguidas}/${NECESIDADES.length}`, etiqueta: "necesidades cubiertas" },
  ];

  const avisos = [
    ...AVISOS_GUION.map((texto) => ({ texto, href: `${BASE}/equipo` })),
    ...SITIOS.filter((s) => s.permiso !== "concedido").map((s) => ({
      texto: `Permiso ${s.permiso === "solicitado" ? "solicitado, sin respuesta" : "sin pedir"}: ${s.lugar}`,
      href: `${BASE}/localizaciones`,
    })),
    ...NECESIDADES.filter((n) => n.estado === "pendiente" && n.departamento === "especialistas").map((n) => ({
      texto: `Seguridad sin resolver: ${n.texto}`,
      href: `${BASE}/desglose`,
    })),
  ];

  const porDepartamento = (Object.keys(DEPARTAMENTOS) as Departamento[])
    .map((d) => {
      const suyas = NECESIDADES.filter((n) => n.departamento === d);
      return { d, total: suyas.length, hechas: suyas.filter((n) => n.estado === "conseguido").length };
    })
    .filter((x) => x.total > 0);

  return (
    <div className="flex flex-col gap-5">
      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
        {cifras.map(({ valor, etiqueta }, i) => (
          <div
            key={etiqueta}
            className="aparecer superficie flex flex-col gap-0.5 px-4 py-3.5"
            style={{ "--retraso": `${i * 30}ms` } as React.CSSProperties}
          >
            <dt className="order-2 text-[12.5px] text-muted-foreground">{etiqueta}</dt>
            <dd className="titular order-1 text-[1.4rem]">{valor}</dd>
          </div>
        ))}
      </dl>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <section aria-labelledby="jornadas" className="aparecer vidrio flex flex-col gap-4 p-5">
          <div className="flex items-center justify-between">
            <h2 id="jornadas" className="titular text-[1.05rem]">Jornadas de rodaje</h2>
            <Link href={`${BASE}/plan`} className="inline-flex items-center gap-1 text-[13px] font-semibold text-[var(--marca)]">
              Ver el plan <ArrowRight aria-hidden className="size-3.5" />
            </Link>
          </div>
          <ul className="flex flex-col gap-3">
            {DEMO.schedule.map((dia) => {
              const datos = JORNADAS.find((j) => j.numero === dia.number);
              const noche = dia.light === "NOCHE";
              return (
                <li key={dia.number}>
                  <Link
                    href={`${BASE}/hojas?jornada=${dia.number}`}
                    className="superficie flex flex-wrap items-center gap-x-5 gap-y-2 p-4"
                  >
                    <span
                      className={`flex w-14 shrink-0 flex-col items-center justify-center gap-0.5 self-stretch border-l-4 py-1.5 ${
                        noche ? "border-[var(--noche)] bg-[var(--noche-fondo)]" : "border-[var(--dia)] bg-[var(--dia-fondo)]"
                      }`}
                    >
                      <span className="etiqueta text-[10px]">Jor.</span>
                      <span className="titular text-[1.6rem] leading-none">{dia.number}</span>
                    </span>
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="titular text-[15px]">
                        Jornada {dia.number} · {noche ? "noche" : "día"}
                      </span>
                      <span className="text-[13px] first-letter:uppercase text-muted-foreground">
                        {datos ? fechaDe(datos.fecha) : ""}
                      </span>
                    </span>
                    <span className="flex flex-col text-[13px]">
                      <span className="inline-flex items-center gap-1.5">
                        <Clock aria-hidden className="size-3.5 text-muted-foreground" /> Citación {datos?.citacion}
                      </span>
                      <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                        <MapPin aria-hidden className="size-3.5" /> {dia.locations.length} sitios ·{" "}
                        {dia.sceneIds.length} escenas · {paginas(dia.eighths)}
                      </span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>

        <section aria-labelledby="avisos" className="aparecer vidrio flex flex-col gap-3 p-5" style={{ "--retraso": "60ms" } as React.CSSProperties}>
          <h2 id="avisos" className="titular text-[1.05rem]">Avisos antes de rodar</h2>
          <ul className="flex flex-col gap-2">
            {avisos.map((a) => (
              <li key={a.texto}>
                <Link href={a.href} className="flex items-start gap-2.5 rounded-none px-2 py-1.5 text-[13.5px] hover:bg-[var(--vidrio-hover)]">
                  <AlertTriangle aria-hidden className="mt-0.5 size-4 shrink-0 text-amber-500" />
                  {a.texto}
                </Link>
              </li>
            ))}
          </ul>
          <p className="mt-auto flex items-start gap-2 rounded-none bg-[var(--vidrio-fondo)] p-3 text-[13px] text-muted-foreground">
            <Sparkles aria-hidden className="mt-0.5 size-4 shrink-0 text-[var(--marca)]" />
            La IA ha propuesto {sugeridas} necesidades que el guion no dice pero las escenas piden. Revísalas en el desglose.
          </p>
        </section>
      </div>

      <section aria-labelledby="preparacion" className="aparecer vidrio flex flex-col gap-4 p-5" style={{ "--retraso": "90ms" } as React.CSSProperties}>
        <div className="flex items-center justify-between">
          <h2 id="preparacion" className="titular text-[1.05rem]">Preparación por departamento</h2>
          <Link href={`${BASE}/desglose`} className="inline-flex items-center gap-1 text-[13px] font-semibold text-[var(--marca)]">
            Ver el desglose <ArrowRight aria-hidden className="size-3.5" />
          </Link>
        </div>
        <ul className="grid gap-x-8 gap-y-3 md:grid-cols-2">
          {porDepartamento.map(({ d, total, hechas }) => (
            <li key={d} className="flex flex-col gap-1.5">
              <span className="flex items-center justify-between text-[13.5px]">
                <span className="inline-flex items-center gap-2 font-medium">
                  <span aria-hidden className="size-2.5 rounded-none" style={{ background: DEPARTAMENTOS[d].color }} />
                  {DEPARTAMENTOS[d].nombre}
                </span>
                <span className="text-muted-foreground">
                  {hechas} de {total}
                </span>
              </span>
              <span
                role="progressbar"
                aria-label={DEPARTAMENTOS[d].nombre}
                aria-valuemin={0}
                aria-valuemax={total}
                aria-valuenow={hechas}
                className="h-2 overflow-hidden rounded-none bg-[color-mix(in_oklab,var(--foreground)_9%,transparent)]"
              >
                <span
                  className="block h-full rounded-none"
                  style={{ width: `${(hechas / total) * 100}%`, background: DEPARTAMENTOS[d].color }}
                />
              </span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
