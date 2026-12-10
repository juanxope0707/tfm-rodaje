import { Plus } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { paginas } from "@/components/chips";
import { EJEMPLOS, rutaEjemplo } from "@/content/ejemplos";
import { RepositorioProyectosSupabase } from "@/infrastructure/supabase/repositorio-proyectos";
import { usuarioActual } from "@/infrastructure/supabase/servidor";

export default function Inicio() {
  return (
    <div className="flex flex-col gap-10">
      <header className="aparecer flex flex-col gap-4 border-b border-border pb-8">
        <p className="etiqueta">Desglose · Plan de rodaje · Hojas · Storyboard</p>
        <h1 className="glitch text-[3.4rem] font-bold leading-[0.88] sm:text-[5rem] lg:text-[6.5rem]">
          Del guion
          <br />
          <span className="texto-marca">al rodaje</span>
        </h1>
        <p className="max-w-xl text-[1.05rem] text-muted-foreground">
          Sube el guion y sale el desglose por departamentos, el plan de rodaje por jornadas y la hoja de cada
          persona del equipo.
        </p>
      </header>

      <section aria-labelledby="titulo-proyectos" className="flex flex-col gap-4">
        <h2 id="titulo-proyectos" className="etiqueta">
          Proyectos
        </h2>
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <li>
            <Link
              href="/proyectos/nuevo"
              className="aparecer group flex h-full min-h-[220px] flex-col justify-between border border-dashed border-border p-5 transition-colors hover:border-[var(--rec)]"
            >
              <span className="etiqueta flex items-center gap-2">
                <span aria-hidden className="size-2 bg-[var(--rec)]" />
                Nueva toma
              </span>
              <span className="flex items-end justify-between gap-4">
                <span className="flex flex-col gap-1.5">
                  <span className="titular text-[1.6rem] leading-none">Nuevo proyecto</span>
                  <span className="text-[13.5px] text-muted-foreground">
                    Sube el guion en PDF o en Fountain, o pégalo. En unos segundos tienes el desglose.
                  </span>
                </span>
                <span aria-hidden className="boton-marca grid size-12 shrink-0 place-items-center">
                  <Plus className="size-6" />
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
              <Pizarra
                href={rutaEjemplo(slug)}
                titulo={analisis.title}
                etiqueta="Ejemplo"
                cifras={[
                  { valor: String(analisis.scenes.length), nombre: "Escenas" },
                  { valor: paginas(analisis.totalEighths).replace(" pág.", ""), nombre: "Páginas" },
                  { valor: String(analisis.schedule.length), nombre: "Jornadas" },
                ]}
                retraso={40 + i * 40}
              />
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

/** Cada proyecto, como la pizarra de una claqueta: franjas, título y casillas. */
function Pizarra({
  href,
  titulo,
  etiqueta,
  cifras,
  retraso = 40,
}: {
  href: string;
  titulo: string;
  etiqueta: string;
  cifras: { valor: string; nombre: string }[];
  retraso?: number;
}) {
  return (
    <Link
      href={href}
      prefetch
      className="aparecer group flex h-full min-h-[220px] flex-col border border-border bg-[var(--superficie)] transition-colors hover:border-foreground"
      style={{ "--retraso": `${retraso}ms` } as React.CSSProperties}
    >
      <span aria-hidden className="franjas block h-4 border-b border-border" />
      <span className="flex items-center justify-between border-b border-border px-4 py-2">
        <span className="etiqueta">Prod.</span>
        <span className="etiqueta">{etiqueta}</span>
      </span>
      <span className="titular glitch flex-1 px-4 py-4 text-[2rem] leading-[0.95]">{titulo}</span>
      <span className="grid border-t border-border" style={{ gridTemplateColumns: `repeat(${cifras.length}, minmax(0, 1fr))` }}>
        {cifras.map((c, i) => (
          <span key={c.nombre} className={`flex flex-col gap-0.5 px-4 py-2.5 ${i > 0 ? "border-l border-border" : ""}`}>
            <span className="etiqueta">{c.nombre}</span>
            <span className="titular text-[1.35rem] leading-none">{c.valor}</span>
          </span>
        ))}
      </span>
    </Link>
  );
}

async function MisProyectos() {
  if (!(await usuarioActual())) return null;

  const proyectos = await new RepositorioProyectosSupabase().list();
  const fecha = new Intl.DateTimeFormat("es-ES", { day: "2-digit", month: "2-digit", year: "2-digit" });
  return proyectos.map((p, i) => (
    <li key={p.id}>
      <Pizarra
        href={`/proyectos/${p.id}`}
        titulo={p.title}
        etiqueta="Tuyo"
        cifras={[
          { valor: String(p.sceneCount), nombre: "Escenas" },
          { valor: fecha.format(new Date(p.updatedAt)), nombre: "Cambiado" },
        ]}
        retraso={40 + i * 40}
      />
    </li>
  ));
}
