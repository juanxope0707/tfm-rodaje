import { REPOSITORIO } from "./cabecera";

export function Pie() {
  return (
    <footer className="mx-auto w-full max-w-6xl px-4 pb-8 md:px-6">
      <div className="flex flex-col items-start justify-between gap-2 border-t border-border pt-6 text-[13px] text-muted-foreground sm:flex-row sm:items-center">
        <p>
          Del guion al rodaje · TFM de <span className="font-semibold text-foreground">Juan Paraíso</span> ·
          Máster en Desarrollo con IA
        </p>
        <a href={REPOSITORIO} target="_blank" rel="noreferrer" className="hover:text-foreground">
          Código abierto en GitHub
        </a>
      </div>
    </footer>
  );
}
