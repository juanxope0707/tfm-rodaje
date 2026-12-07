import { CheckCircle2, Clock3, MapPin, Moon, Sun, XCircle } from "lucide-react";
import { dias, paginas } from "@/components/chips";
import type { EstadoPermiso } from "@/content/ejemplos/tipos";
import { ejemploDe, tituloDe } from "../ejemplo";

export function generateMetadata({ params }: PageProps<"/proyectos/ejemplo/[slug]/localizaciones">) {
  return tituloDe(params, "Localizaciones");
}

const PERMISO: Record<EstadoPermiso, { texto: string; Icono: typeof CheckCircle2; clase: string }> = {
  concedido: { texto: "Permiso concedido", Icono: CheckCircle2, clase: "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300" },
  solicitado: { texto: "Permiso solicitado", Icono: Clock3, clase: "bg-amber-500/14 text-amber-700 dark:text-amber-300" },
  pendiente: { texto: "Permiso sin pedir", Icono: XCircle, clase: "bg-red-500/12 text-red-700 dark:text-red-300" },
};

export default async function Localizaciones({ params }: PageProps<"/proyectos/ejemplo/[slug]/localizaciones">) {
  const { proyecto, jornadaDe, sitioReal } = await ejemploDe(params);
  return (
    <ul className="grid gap-4 xl:grid-cols-2">
      {proyecto.analisis.places.map((p, i) => {
        const real = sitioReal(p.location);
        const permiso = real ? PERMISO[real.permiso] : null;
        const jornadas = [...new Set(p.sceneIds.map(jornadaDe))].filter(Boolean).sort();
        return (
          <li
            key={p.location}
            className="aparecer vidrio flex flex-col gap-4 p-5"
            style={{ "--retraso": `${i * 40}ms` } as React.CSSProperties}
          >
            <div className="flex items-start gap-3">
              <span className="grid size-11 shrink-0 place-items-center rounded-[13px] bg-[var(--vidrio-fondo)] text-[var(--marca)]">
                <MapPin aria-hidden className="size-5" />
              </span>
              <div className="min-w-0 flex-1">
                <h2 className="titular text-[15px] uppercase">{p.location}</h2>
                {real && (
                  <p className="text-[13.5px] text-muted-foreground">
                    {real.lugar} · {real.zona}
                  </p>
                )}
              </div>
              {permiso && (
                <span className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[12px] font-semibold ${permiso.clase}`}>
                  <permiso.Icono aria-hidden className="size-3.5" />
                  {permiso.texto}
                </span>
              )}
            </div>

            <dl className="grid grid-cols-3 gap-2 text-center">
              <div className="superficie px-2 py-2.5">
                <dt className="text-[11.5px] text-muted-foreground">Escenas</dt>
                <dd className="titular text-[1.1rem]">{p.sceneIds.length}</dd>
              </div>
              <div className="superficie px-2 py-2.5">
                <dt className="text-[11.5px] text-muted-foreground">Páginas</dt>
                <dd className="titular text-[1.1rem]">{paginas(p.dayEighths + p.nightEighths).replace(" pág.", "")}</dd>
              </div>
              <div className="superficie px-2 py-2.5">
                <dt className="text-[11.5px] text-muted-foreground">Jornadas</dt>
                <dd className="titular text-[1.1rem]">{jornadas.join(" y ") || "—"}</dd>
              </div>
            </dl>

            <div className="flex flex-wrap gap-2 text-[12.5px]">
              {p.dayEighths > 0 && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[var(--dia-fondo)] px-2.5 py-1 font-semibold text-[var(--dia)]">
                  <Sun aria-hidden className="size-3.5" /> {paginas(p.dayEighths)} de día
                </span>
              )}
              {p.nightEighths > 0 && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[var(--noche-fondo)] px-2.5 py-1 font-semibold text-[var(--noche)]">
                  <Moon aria-hidden className="size-3.5" /> {paginas(p.nightEighths)} de noche
                </span>
              )}
              <span className="rounded-full border border-border px-2.5 py-1 text-muted-foreground">
                Estimado: {dias(p.estimatedDays)} de rodaje
              </span>
            </div>

            <div className="flex flex-col gap-1">
              <p className="text-[12px] font-bold uppercase tracking-wide text-muted-foreground">Decorados del guion</p>
              <ul className="flex flex-wrap gap-1.5">
                {p.sets.map((s) => (
                  <li key={s} className="rounded-[8px] bg-[var(--vidrio-fondo)] px-2 py-1 text-[12.5px] font-medium">
                    {s}
                  </li>
                ))}
              </ul>
            </div>

            {real && <p className="border-t border-border pt-3 text-[13.5px] leading-relaxed">{real.notas}</p>}
          </li>
        );
      })}
    </ul>
  );
}
