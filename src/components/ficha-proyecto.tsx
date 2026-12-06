import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import type { ScriptAnalysis } from "@/application/analizar-guion";
import { dias, paginas } from "./chips";
import { VistaDesglose } from "./vista-desglose";

/** Cabecera, cifras y desglose de un proyecto. La usan igual el ejemplo y los proyectos guardados. */
export function FichaProyecto({ analisis, guion }: { analisis: ScriptAnalysis; guion?: string }) {
  const cifras = [
    { valor: paginas(analisis.totalEighths).replace(" pág.", ""), etiqueta: "páginas" },
    { valor: String(analisis.scenes.length), etiqueta: "escenas" },
    { valor: String(analisis.places.length), etiqueta: "localizaciones" },
    { valor: String(analisis.characters.length), etiqueta: "personajes con diálogo" },
    { valor: dias(analisis.schedule.length).split(" ")[0], etiqueta: "jornadas de rodaje" },
  ];

  return (
    <>
      <header className="aparecer flex flex-col gap-1.5">
        <h1 className="titular text-[1.75rem] md:text-[2rem]">{analisis.title}</h1>
        {analisis.author && <p className="text-muted-foreground">{analisis.author}</p>}
      </header>
      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {cifras.map(({ valor, etiqueta }, i) => (
          <div
            key={etiqueta}
            className={`aparecer superficie flex flex-col gap-0.5 px-4 py-3.5 ${i === 0 ? "col-span-2 sm:col-span-1" : ""}`}
            style={{ "--retraso": `${i * 40}ms` } as React.CSSProperties}
          >
            <dt className="order-2 text-[12.5px] text-muted-foreground">{etiqueta}</dt>
            <dd className="titular order-1 text-[1.35rem]">{valor}</dd>
          </div>
        ))}
      </dl>
      <VistaDesglose analisis={analisis} guion={guion} />
    </>
  );
}

/** Enlace de vuelta a la lista de proyectos, igual en todas las fichas. */
export function VolverAProyectos() {
  return (
    <Link href="/" className="inline-flex w-fit items-center gap-1.5 text-[14px] text-muted-foreground hover:text-foreground">
      <ArrowLeft aria-hidden className="size-4" />
      Proyectos
    </Link>
  );
}
