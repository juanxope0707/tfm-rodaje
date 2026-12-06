import type { Metadata } from "next";
import { TableroDesglose } from "@/components/proyecto/tablero-desglose";
import { DEMO } from "@/content/demo";

export const metadata: Metadata = { title: `${DEMO.title} · Desglose` };

export default function Desglose() {
  return <TableroDesglose />;
}
