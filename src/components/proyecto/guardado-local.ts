"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";
import type { Necesidad } from "@/content/ejemplos/tipos";
import { consultas } from "./datos-ejemplo";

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

const INICIALES = new Map<string, Conseguidas>();

/** Lo que el ejemplo trae ya conseguido. Una sola vez por proyecto, para que sea estable. */
function conseguidasIniciales(slug: string): Conseguidas {
  let inicial = INICIALES.get(slug);
  if (!inicial) {
    const { proyecto } = consultas(slug);
    inicial = Object.fromEntries(proyecto.necesidades.map((n) => [claveNecesidad(n), n.estado === "conseguido"]));
    INICIALES.set(slug, inicial);
  }
  return inicial;
}

/**
 * Qué necesidades están ya conseguidas, y cómo marcar o desmarcar una. Lo comparten desglose y
 * presupuesto. Cada proyecto de ejemplo guarda sus marcas aparte.
 */
export function useConseguidas(slug: string): [(n: Necesidad) => boolean, (n: Necesidad) => void, () => void] {
  const inicial = conseguidasIniciales(slug);
  const [mapa, guardar] = useGuardado<Conseguidas>(`${slug}:conseguidas`, inicial);
  const tiene = useCallback((n: Necesidad) => Boolean(mapa[claveNecesidad(n)]), [mapa]);
  const alternar = useCallback(
    (n: Necesidad) => guardar({ ...mapa, [claveNecesidad(n)]: !mapa[claveNecesidad(n)] }),
    [mapa, guardar],
  );
  const reiniciar = useCallback(() => guardar(inicial), [guardar, inicial]);
  return [tiene, alternar, reiniciar];
}
