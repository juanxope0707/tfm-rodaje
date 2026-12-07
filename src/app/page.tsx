import { Clapperboard, FilePlus2 } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { dias, paginas } from "@/components/chips";
import { EJEMPLOS, rutaEjemplo } from "@/content/ejemplos";
import { RepositorioProyectosSupabase } from "@/infrastructure/supabase/repositorio-proyectos";
import { usuarioActual } from "@/infrastructure/supabase/servidor";

const TARJETA = "aparecer superficie flex min-h-[184px] flex-col gap-3 p-5";

export default function Inicio() {
  return (
    <div className="flex flex-col gap-7">
      <header className="aparecer flex flex-col gap-1.5">
        <h1 className="titular text-[1.75rem] md:text-[2rem]">Proyectos</h1>
        <p className="text-muted-foreground">Abre un proyecto o crea uno nuevo subiendo el guion.</p>
      </header>

      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <li>
          <Link
            href="/proyectos/nuevo"
            className={`${TARJETA} h-full items-start justify-between border-dashed hover:border-[var(--marca)]`}
          >
            <span aria-hidden className="boton-marca grid size-12 place-items-center rounded-[14px]">
              <FilePlus2 className="size-6" />
            </span>
            <span className="flex flex-col gap-1">
              <span className="titular text-[1.15rem]">Nuevo proyecto</span>
              <span className="text-[13.5px] text-muted-foreground">
                Sube el guion en formato Fountain o pégalo. En unos segundos tienes el desglose.
              </span>
            </span>
          </Link>
        </li>

        {/* Lee la sesión: va dentro de Suspense y el resto de la página sale al instante */}
        <Suspense fallback={null}>
          <MisProyectos />
        </Suspense>

        {EJEMPLOS.map(({ slug, analisis }, i) => (
          <li key={slug}>
            <TarjetaProyecto
              href={rutaEjemplo(slug)}
              titulo={analisis.title}
              detalle={`${analisis.scenes.length} escenas · ${paginas(analisis.totalEighths)} · ${dias(analisis.schedule.length)}`}
              etiqueta="Ejemplo"
              retraso={40 + i * 40}
            />
          </li>
        ))}
      </ul>
    </div>
  );
}

function TarjetaProyecto({
  href,
  titulo,
  detalle,
  etiqueta,
  retraso = 40,
}: {
  href: string;
  titulo: string;
  detalle: string;
  etiqueta?: string;
  retraso?: number;
}) {
  return (
    <Link href={href} prefetch className={`${TARJETA} h-full`} style={{ "--retraso": `${retraso}ms` } as React.CSSProperties}>
      <span className="flex items-start justify-between gap-3">
        <span
          aria-hidden
          className="grid size-12 shrink-0 place-items-center rounded-[14px] border border-border bg-[var(--vidrio-fondo)] text-[var(--marca)]"
        >
          <Clapperboard className="size-6" />
        </span>
        {etiqueta && (
          <span className="rounded-full border border-border px-2.5 py-0.5 text-[11.5px] font-medium text-muted-foreground">
            {etiqueta}
          </span>
        )}
      </span>
      <span className="mt-auto flex flex-col gap-1">
        <span className="titular line-clamp-2 text-[1.15rem]">{titulo}</span>
        <span className="text-[13px] text-muted-foreground">{detalle}</span>
      </span>
    </Link>
  );
}

async function MisProyectos() {
  if (!(await usuarioActual())) return null;

  const proyectos = await new RepositorioProyectosSupabase().list();
  const fecha = new Intl.DateTimeFormat("es-ES", { day: "numeric", month: "short", year: "numeric" });
  return proyectos.map((p, i) => (
    <li key={p.id}>
      <TarjetaProyecto
        href={`/proyectos/${p.id}`}
        titulo={p.title}
        detalle={`${p.sceneCount} ${p.sceneCount === 1 ? "escena" : "escenas"} · ${fecha.format(new Date(p.updatedAt))}`}
        retraso={40 + i * 40}
      />
    </li>
  ));
}
