import type { Metadata } from "next";
import { Suspense } from "react";
import { HojaRodaje } from "@/components/proyecto/hoja-rodaje";
import { DEMO } from "@/content/demo";

export const metadata: Metadata = { title: `${DEMO.title} · Hojas de rodaje` };

export default function Hojas() {
  // La jornada llega en la URL (?jornada=2): se lee en el cliente, dentro de Suspense
  return (
    <Suspense fallback={<div className="superficie h-[480px] animate-pulse opacity-60" />}>
      <HojaRodaje />
    </Suspense>
  );
}
