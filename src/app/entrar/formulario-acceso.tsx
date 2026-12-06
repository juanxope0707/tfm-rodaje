"use client";

import { LoaderCircle } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useActionState, useId, useState } from "react";
import { entrar, registrarse, type EstadoAcceso } from "./acciones";

type Modo = "entrar" | "registro";

const CAMPO =
  "h-11 w-full rounded-[12px] border border-border bg-[var(--vidrio-fondo)] px-3.5 text-[15px] outline-none transition focus:border-[var(--marca)] focus:ring-2 focus:ring-[var(--marca)]/25";

export function FormularioAcceso() {
  const parametros = useSearchParams();
  const [modo, setModo] = useState<Modo>("entrar");
  const [estadoEntrar, accionEntrar, entrando] = useActionState<EstadoAcceso, FormData>(entrar, {});
  const [estadoRegistro, accionRegistro, registrando] = useActionState<EstadoAcceso, FormData>(registrarse, {});
  const id = useId();

  const estado = modo === "entrar" ? estadoEntrar : estadoRegistro;
  const pendiente = entrando || registrando;
  const enlaceCaducado = parametros.get("error") === "enlace";

  return (
    <div className="flex flex-col gap-5">
      <div role="tablist" aria-label="Entrar o crear cuenta" className="carril w-full">
        {(["entrar", "registro"] as const).map((m) => (
          <button
            key={m}
            type="button"
            role="tab"
            aria-selected={modo === m}
            onClick={() => setModo(m)}
            className="pestana flex-1 justify-center"
          >
            {m === "entrar" ? "Entrar" : "Crear cuenta"}
          </button>
        ))}
      </div>

      <form action={modo === "entrar" ? accionEntrar : accionRegistro} className="flex flex-col gap-4" noValidate>
        <input type="hidden" name="siguiente" value={parametros.get("siguiente") ?? "/"} />
        <div className="flex flex-col gap-1.5">
          <label htmlFor={`${id}-email`} className="text-[13.5px] font-semibold">
            Correo
          </label>
          <input
            id={`${id}-email`}
            name="email"
            type="email"
            autoComplete="email"
            required
            defaultValue={estado.email}
            key={`${modo}-${estado.email ?? ""}`}
            className={CAMPO}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor={`${id}-password`} className="text-[13.5px] font-semibold">
            Contraseña
          </label>
          <input
            id={`${id}-password`}
            name="password"
            type="password"
            autoComplete={modo === "entrar" ? "current-password" : "new-password"}
            minLength={8}
            required
            className={CAMPO}
          />
          {modo === "registro" && <p className="text-[12.5px] text-muted-foreground">Al menos 8 caracteres.</p>}
        </div>

        <div aria-live="polite" className="min-h-0">
          {enlaceCaducado && !estado.error && !estado.aviso && (
            <p className="rounded-[12px] bg-[var(--dia-fondo)] px-3.5 py-2.5 text-[13.5px] text-[var(--dia)]">
              El enlace no es válido o ha caducado. Entra con tu correo y contraseña.
            </p>
          )}
          {estado.error && (
            <p role="alert" className="rounded-[12px] bg-red-500/10 px-3.5 py-2.5 text-[13.5px] text-red-700 dark:text-red-300">
              {estado.error}
            </p>
          )}
          {estado.aviso && (
            <p className="rounded-[12px] bg-[var(--vidrio-fondo)] px-3.5 py-2.5 text-[13.5px] text-[var(--marca)]">
              {estado.aviso}
            </p>
          )}
        </div>

        <button
          type="submit"
          disabled={pendiente}
          className="boton-marca inline-flex h-11 items-center justify-center gap-2 rounded-full text-[15px] font-semibold disabled:opacity-70"
        >
          {pendiente && <LoaderCircle aria-hidden className="size-4 animate-spin" />}
          {modo === "entrar" ? "Entrar" : "Crear cuenta"}
        </button>
      </form>
    </div>
  );
}
