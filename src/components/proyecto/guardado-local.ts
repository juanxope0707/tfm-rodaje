"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";
import { NECESIDADES, type Necesidad } from "@/content/ejemplo-produccion";

/**
 * Estado del prototipo guardado en el navegador (localStorage), para que lo que se marca o se
 * cambia siga ahí al recargar. En los proyectos reales esto va a Supabase.
 */
const oyentes = new Set<() => void>();

function suscribir(aviso: () => void) {
  oyentes.add(aviso);
  window.addEventListener("storage", aviso);
  return () => {
    oyentes.delete(aviso);
    window.removeEventListener("storage", aviso);
  };
}

/** `inicial` tiene que ser estable (una constante del módulo). */
export function useGuardado<T>(clave: string, inicial: T): [T, (nuevo: T) => void] {
  const crudo = useSyncExternalStore(
    suscribir,
    () => localStorage.getItem(clave),
    () => null,
  );
  const valor = useMemo(() => {
    if (!crudo) return inicial;
    try {
      return JSON.parse(crudo) as T;
    } catch {
      return inicial;
    }
  }, [crudo, inicial]);
  const guardar = useCallback(
    (nuevo: T) => {
      localStorage.setItem(clave, JSON.stringify(nuevo));
      for (const aviso of oyentes) aviso();
    },
    [clave],
  );
  return [valor, guardar];
}

/** Necesidades marcadas como conseguidas, por clave "escena|texto". */
export type Conseguidas = Record<string, boolean>;

export const claveNecesidad = (n: { escenaId: string; texto: string }) => `${n.escenaId}|${n.texto}`;

const CONSEGUIDAS_INICIAL: Conseguidas = Object.fromEntries(
  NECESIDADES.map((n) => [claveNecesidad(n), n.estado === "conseguido"]),
);

/** Qué necesidades están ya conseguidas, y cómo marcar o desmarcar una. Lo comparten desglose y presupuesto. */
export function useConseguidas(): [(n: Necesidad) => boolean, (n: Necesidad) => void, () => void] {
  const [mapa, guardar] = useGuardado<Conseguidas>("marea-baja:conseguidas", CONSEGUIDAS_INICIAL);
  const tiene = useCallback((n: Necesidad) => Boolean(mapa[claveNecesidad(n)]), [mapa]);
  const alternar = useCallback(
    (n: Necesidad) => guardar({ ...mapa, [claveNecesidad(n)]: !mapa[claveNecesidad(n)] }),
    [mapa, guardar],
  );
  const reiniciar = useCallback(() => guardar(CONSEGUIDAS_INICIAL), [guardar]);
  return [tiene, alternar, reiniciar];
}
