import { TableroPresupuesto } from "@/components/proyecto/tablero-presupuesto";
import { ejemploDe, tituloDe } from "../ejemplo";

// Ejemplo estático: la validación de navegación instantánea no aplica (ADR-024).
export const instant = false;

export function generateMetadata({ params }: PageProps<"/proyectos/ejemplo/[slug]/presupuesto">) {
  return tituloDe(params, "Presupuesto");
}

export default async function Presupuesto({ params }: PageProps<"/proyectos/ejemplo/[slug]/presupuesto">) {
  const { proyecto } = await ejemploDe(params);
  return <TableroPresupuesto proyecto={proyecto} />;
}
