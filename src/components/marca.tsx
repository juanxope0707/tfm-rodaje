import Link from "next/link";
import { Logo } from "./logo";

/** Logo y nombre de la app, enlazados al inicio. */
export function Marca() {
  return (
    <Link href="/" className="flex items-center gap-2.5 rounded-full pr-1" aria-label="Del guion al rodaje, inicio">
      <Logo className="size-9 shrink-0 drop-shadow-[0_6px_10px_rgb(0_110_240/0.35)]" />
      <span className="titular hidden text-[15px] leading-none sm:inline">
        Del guion <span className="texto-marca">al rodaje</span>
      </span>
    </Link>
  );
}
