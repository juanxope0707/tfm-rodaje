import type { Metadata } from "next";
import { TableroPresupuesto } from "@/components/proyecto/tablero-presupuesto";
import { DEMO } from "@/content/demo";

export const metadata: Metadata = { title: `${DEMO.title} · Presupuesto` };

export default function Presupuesto() {
  return <TableroPresupuesto />;
}
