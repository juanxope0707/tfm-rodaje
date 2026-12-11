import { ArrowRight, CalendarDays, ClipboardList, MapPin, Users } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { dias, paginas } from "@/components/chips";
import { Cargando } from "./cargando";
import { proyectoDe, rutaProyecto } from "./espacio";

export const metadata = { title: "Resumen del proyecto" };

export default function Resumen({ params }: PageProps<"/proyectos/[id]">) {
  return (
    <Suspense fallback={<Cargando />}>
      <Contenido params={params} />
    </Suspense>
  );
}

async function Contenido({ params }: { params: PageProps<"/proyectos/[id]">["params"] }) {
  const { guardado, consultas } = await proyectoDe(params);
  const { analisis, necesidades } = consultas.proyecto;
  const BASE = rutaProyecto(guardado.id);
  const cifras = [
    { valor: paginas(analisis.totalEighths).replace(" pág.", ""), etiqueta: "páginas" },
    { valor: String(analisis.scenes.length), etiqueta: "escenas" },
    { valor: String(analisis.places.length), etiqueta: "localizaciones" },
    { valor: String(analisis.characters.length), etiqueta: "personajes con diálogo" },
    { valor: dias(analisis.schedule.length).split(" ")[0], etiqueta: "jornadas propuestas" },
  ];
  // Lo que el proyecto aún no tiene guardado: se dice qué es y dónde se verá, sin inventarlo
  const pendientes = [
    {
      Icono: CalendarDays,
      titulo: "Fechas y horarios",
      texto: "El plan es una propuesta calculada desde el guion. Las jornadas todavía no tienen fecha ni hora de citación.",
      href: `${BASE}/plan`,
    },
    {
      Icono: ClipboardList,
      titulo: "Necesidades",
      texto: necesidades.length
        ? `${necesidades.filter((n) => n.estado === "conseguido").length} de ${necesidades.length} conseguidas. La IA propondrá lo que el guion menciona cuando lo lea.`
        : "Añade en el desglose lo que haga falta en cada escena. La IA propondrá lo que el guion menciona cuando lo lea.",
      href: `${BASE}/desglose`,
    },
    {
      Icono: MapPin,
      titulo: "Sitios reales",
      texto: "Cada localización del guion espera su dirección y, si es en la calle, su permiso.",
      href: `${BASE}/localizaciones`,
    },
    {
      Icono: Users,
      titulo: "Reparto y equipo",
      texto: "Sin equipo ni fechas no hay hojas de rodaje que repartir todavía.",
      href: `${BASE}/hojas`,
    },
  ];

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
            <h2 id="jornadas" className="titular text-[1.05rem]">Jornadas propuestas</h2>
            <Link href={`${BASE}/plan`} className="inline-flex items-center gap-1 text-[13px] font-semibold text-[var(--marca)]">
              Ver el plan <ArrowRight aria-hidden className="size-3.5" />
            </Link>
          </div>
          <ul className="flex flex-col gap-3">
            {analisis.schedule.map((dia) => {
              const noche = dia.light === "NOCHE";
              return (
                <li key={dia.number} className="superficie flex flex-wrap items-center gap-x-5 gap-y-2 p-4">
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
                    <span className="truncate text-[13px] text-muted-foreground">{dia.locations.join(" · ")}</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-[13px] text-muted-foreground">
                    <MapPin aria-hidden className="size-3.5" /> {dia.locations.length}{" "}
                    {dia.locations.length === 1 ? "sitio" : "sitios"} · {dia.sceneIds.length} escenas · {paginas(dia.eighths)}
                  </span>
                </li>
              );
            })}
          </ul>
        </section>

        <section aria-labelledby="pendiente" className="aparecer vidrio flex flex-col gap-3 p-5" style={{ "--retraso": "60ms" } as React.CSSProperties}>
          <h2 id="pendiente" className="titular text-[1.05rem]">Lo que falta por preparar</h2>
          <ul className="flex flex-col gap-1">
            {pendientes.map(({ Icono, titulo, texto, href }) => (
              <li key={titulo}>
                <Link href={href} className="flex items-start gap-2.5 px-2 py-2 hover:bg-[var(--vidrio-hover)]">
                  <Icono aria-hidden className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                  <span className="flex flex-col gap-0.5">
                    <span className="text-[13.5px] font-semibold">{titulo}</span>
                    <span className="text-[13px] text-muted-foreground">{texto}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
