import { LogIn, LogOut } from "lucide-react";
import Link from "next/link";
import { salir } from "@/app/entrar/acciones";
import { usuarioActual } from "@/infrastructure/supabase/servidor";

/** Entrar o salir, en la cabecera. Lee la sesión: siempre dentro de un Suspense. */
export async function EstadoSesion() {
  const usuario = await usuarioActual();
  if (!usuario) {
    return (
      <Link
        href="/entrar"
        className="pildora-vidrio inline-flex h-10 items-center gap-1.5 rounded-full px-3.5 text-[14px] font-semibold"
      >
        <LogIn aria-hidden className="size-4" />
        Entrar
      </Link>
    );
  }
  return (
    <form action={salir} className="flex items-center gap-1.5">
      <span
        title={usuario.email}
        aria-label={`Sesión de ${usuario.email}`}
        className="grid size-10 place-items-center rounded-full text-[14px] font-bold text-[#ffffff]"
        style={{ backgroundImage: "var(--degradado-marca)" }}
      >
        {usuario.email.slice(0, 1).toUpperCase()}
      </span>
      <button
        type="submit"
        aria-label="Salir"
        title="Salir"
        className="pildora-vidrio grid size-10 place-items-center rounded-full"
      >
        <LogOut aria-hidden className="size-[18px]" />
      </button>
    </form>
  );
}
