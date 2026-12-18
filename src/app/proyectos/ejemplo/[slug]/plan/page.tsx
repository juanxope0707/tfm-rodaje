import { TableroPlan } from "@/components/proyecto/tablero-plan";
import { ejemploDe, tituloDe } from "../ejemplo";

// Ejemplo estático: la validación de navegación instantánea no aplica (ADR-024).
export const instant = false;

export function generateMetadata({ params }: PageProps<"/proyectos/ejemplo/[slug]/plan">) {
  return tituloDe(params, "Plan de rodaje");
}

export default async function Plan({ params }: PageProps<"/proyectos/ejemplo/[slug]/plan">) {
  const { proyecto } = await ejemploDe(params);
  return <TableroPlan proyecto={proyecto} />;
}
