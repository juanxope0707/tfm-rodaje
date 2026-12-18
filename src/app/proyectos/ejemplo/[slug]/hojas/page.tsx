import { Suspense } from "react";
import { HojaRodaje } from "@/components/proyecto/hoja-rodaje";
import { ejemploDe, tituloDe } from "../ejemplo";

// Ejemplo estático: la validación de navegación instantánea no aplica (ADR-024).
export const instant = false;

export function generateMetadata({ params }: PageProps<"/proyectos/ejemplo/[slug]/hojas">) {
  return tituloDe(params, "Hojas de rodaje");
}

export default async function Hojas({ params }: PageProps<"/proyectos/ejemplo/[slug]/hojas">) {
  const { proyecto } = await ejemploDe(params);
  // La jornada llega en la URL (?jornada=2): se lee en el cliente, dentro de Suspense
  return (
    <Suspense fallback={<div className="superficie h-[480px] animate-pulse opacity-60" />}>
      <HojaRodaje proyecto={proyecto} />
    </Suspense>
  );
}
