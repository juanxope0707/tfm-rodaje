import Link from "next/link";
import { Logo } from "./logo";

/** Logo y nombre de la app, enlazados al inicio. Al pasar el ratón, un glitch de color. */
export function Marca() {
  return (
    <Link href="/" className="group flex items-center gap-2.5 pr-1" aria-label="Del guion al rodaje, inicio">
      <Logo className="size-9 shrink-0" />
      <span className="titular aberracion glitch hidden text-[19px] leading-none sm:inline">
        Del guion <span className="texto-marca">al rodaje</span>
      </span>
    </Link>
  );
}
