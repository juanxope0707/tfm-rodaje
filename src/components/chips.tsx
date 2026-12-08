import { Moon, Sun, SunMoon } from "lucide-react";
import { formatEighths } from "@/domain/eighths";
import type { TimeOfDay } from "@/domain/script";

const LUZ = {
  DIA: { texto: "Día", Icono: Sun, clase: "text-[var(--dia)] bg-[var(--dia-fondo)]" },
  NOCHE: { texto: "Noche", Icono: Moon, clase: "text-[var(--noche)] bg-[var(--noche-fondo)]" },
  SIN_DEFINIR: { texto: "Sin definir", Icono: SunMoon, clase: "text-muted-foreground bg-[var(--vidrio-fondo)]" },
} as const;

const BASE = "inline-flex items-center gap-1 rounded-none px-2.5 py-0.5 text-[12px] font-semibold whitespace-nowrap";

export function ChipLuz({ luz }: { luz: TimeOfDay }) {
  const { texto, Icono, clase } = LUZ[luz];
  return (
    <span className={`${BASE} ${clase}`}>
      <Icono aria-hidden className="size-3.5" />
      {texto}
    </span>
  );
}

export function ChipNeutro({ children }: { children: React.ReactNode }) {
  return <span className={`${BASE} border border-border text-muted-foreground`}>{children}</span>;
}

/** "3/8 pág.", "1 pág.", "1 4/8 pág." */
export function paginas(octavos: number): string {
  return `${formatEighths(octavos)} pág.`;
}

export function dias(n: number): string {
  return n === 1 ? "1 jornada" : `${n} jornadas`;
}
