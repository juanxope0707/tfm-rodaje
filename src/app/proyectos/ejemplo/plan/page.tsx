import type { Metadata } from "next";
import { TableroPlan } from "@/components/proyecto/tablero-plan";
import { DEMO } from "@/content/demo";

export const metadata: Metadata = { title: `${DEMO.title} · Plan de rodaje` };

export default function Plan() {
  return <TableroPlan />;
}
