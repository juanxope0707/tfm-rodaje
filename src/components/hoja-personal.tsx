import { CalendarDays, Clock, MapPin, Package, Shirt } from "lucide-react";
import type { PublicSheet } from "@/application/hojas";
import { NOMBRE_CATEGORIA } from "@/components/proyecto/proyecto-guardado";
import { paginas } from "@/components/chips";
import type { NeedCategory } from "@/application/necesidades";
import { enlaceMapa, mapaIncrustado } from "@/infrastructure/mapas/openstreetmap";
import { BotonImprimir } from "./boton-imprimir";

const FECHA = new Intl.DateTimeFormat("es-ES", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
const fecha = (iso: string) => FECHA.format(new Date(`${iso}T12:00:00Z`));
const categoria = (c: string) => NOMBRE_CATEGORIA[c as NeedCategory] ?? c;

/**
 * Hoja de rodaje de una persona (RF-11): solo lo suyo, legible en el móvil y lista para imprimir. Letra
 * grande y alto contraste: se mira de pie, con prisa y a veces al sol.
 */
export function HojaPersonal({ hoja }: { hoja: PublicSheet }) {
  const { person, days } = hoja;
  return (
    <article className="mx-auto flex w-full max-w-[720px] flex-col gap-4 text-[15px]">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[12px] font-bold uppercase tracking-wider text-muted-foreground">Hoja de rodaje</p>
          <h1 className="titular text-[1.6rem] leading-tight">{hoja.projectTitle}</h1>
          <p className="text-[15px]">
            <span className="font-semibold">{person.name}</span> · {person.role}
            {person.character && <span className="text-muted-foreground"> ({person.character})</span>}
          </p>
        </div>
        <BotonImprimir />
      </header>

      {days.length === 0 ? (
        <p className="vidrio p-5">
          {person.character
            ? `${person.character} no sale en ninguna jornada del plan por ahora.`
            : "El plan todavía no tiene jornadas con escenas."}
        </p>
      ) : (
        days.map((d) => (
          <section
            key={d.number}
            aria-labelledby={`jornada-${d.number}`}
            className="flex flex-col gap-4 rounded-none bg-white p-5 text-[#0b1a2e] shadow-[0_20px_50px_-30px_rgb(0_0_0/0.55)] print:break-inside-avoid print:shadow-none"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-[#0b1a2e] pb-3">
              <h2 id={`jornada-${d.number}`} className="flex items-center gap-2 text-[17px] font-bold first-letter:uppercase">
                <CalendarDays aria-hidden className="size-5" />
                {d.date ? fecha(d.date) : "Fecha por confirmar"}
                <span className="text-[13px] font-semibold text-[#64748b]">· Jornada {d.number}</span>
              </h2>
              <p className="flex items-center gap-2 rounded-none bg-[#0b1a2e] px-4 py-2 text-[#ffffff]">
                <Clock aria-hidden className="size-4" />
                <span className="text-[12px] uppercase tracking-wider text-slate-300">Citación</span>
                <span className="text-[22px] font-bold leading-none">{d.callTime ?? "Por confirmar"}</span>
              </p>
            </div>

            <div className="flex flex-col gap-3">
              <h3 className="text-[12px] font-bold uppercase tracking-wider text-[#64748b]">Dónde</h3>
              {d.locations.map((l) => (
                <div key={l.name} className="flex flex-col gap-2">
                  <p className="flex items-start gap-2">
                    <MapPin aria-hidden className="mt-0.5 size-4 shrink-0" />
                    <span>
                      <span className="font-semibold">{l.name}</span>
                      {l.address && <span className="block text-[14px] text-[#475569]">{l.address}</span>}
                    </span>
                  </p>
                  {l.latitude !== undefined && l.longitude !== undefined && (
                    <>
                      <iframe
                        title={`Mapa de ${l.name}`}
                        src={mapaIncrustado({ latitude: l.latitude, longitude: l.longitude })}
                        loading="lazy"
                        referrerPolicy="no-referrer"
                        className="h-48 w-full border border-[#e2e8f0] print:hidden"
                      />
                      <a
                        href={enlaceMapa({ latitude: l.latitude, longitude: l.longitude })}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="self-start text-[14px] font-semibold text-[#1d4ed8] underline"
                      >
                        Abrir en el mapa
                      </a>
                    </>
                  )}
                </div>
              ))}
            </div>

            <div className="flex flex-col gap-2">
              <h3 className="text-[12px] font-bold uppercase tracking-wider text-[#64748b]">
                {person.character ? "Tus escenas" : "Escenas de la jornada"}
              </h3>
              <ol className="flex flex-col gap-2">
                {d.scenes.map((s) => (
                  <li key={s.id} className="border-l-4 border-[#0b1a2e] pl-3">
                    <p className="font-bold uppercase">
                      {s.number ?? s.order}. {s.heading}
                    </p>
                    <p className="text-[14px] text-[#475569]">
                      {paginas(s.eighths)}
                      {s.characters.length > 0 && ` · ${s.characters.join(", ")}`}
                    </p>
                  </li>
                ))}
              </ol>
            </div>

            <div className="flex flex-col gap-2">
              <h3 className="flex items-center gap-2 text-[12px] font-bold uppercase tracking-wider text-[#64748b]">
                <Package aria-hidden className="size-4" /> Te toca traer
              </h3>
              {d.bring.length === 0 ? (
                <p className="text-[14px] text-[#475569]">Nada asignado para esta jornada.</p>
              ) : (
                <ul className="flex list-disc flex-col gap-1 pl-5">
                  {d.bring.map((n) => (
                    <li key={n.id}>
                      {n.description} <span className="text-[13px] text-[#64748b]">· {categoria(n.category)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {d.forScenes.length > 0 && (
              <div className="flex flex-col gap-2">
                <h3 className="flex items-center gap-2 text-[12px] font-bold uppercase tracking-wider text-[#64748b]">
                  <Shirt aria-hidden className="size-4" /> Vestuario y maquillaje de tus escenas
                </h3>
                <ul className="flex list-disc flex-col gap-1 pl-5">
                  {d.forScenes.map((n) => (
                    <li key={n.id}>{n.description}</li>
                  ))}
                </ul>
              </div>
            )}
          </section>
        ))
      )}
      <p className="text-[12.5px] text-muted-foreground">
        Enlace personal: no lo reenvíes. Deja de abrir el {fecha(hoja.expiresAt.slice(0, 10))} o si producción lo revoca.
      </p>
    </article>
  );
}
