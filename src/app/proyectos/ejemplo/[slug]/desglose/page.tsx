import { TableroDesglose } from "@/components/proyecto/tablero-desglose";
import { ejemploDe, tituloDe } from "../ejemplo";

// Ejemplo estático: la validación de navegación instantánea no aplica (ADR-024).
export const instant = false;

export function generateMetadata({ params }: PageProps<"/proyectos/ejemplo/[slug]/desglose">) {
  return tituloDe(params, "Desglose");
}

export default async function Desglose({ params }: PageProps<"/proyectos/ejemplo/[slug]/desglose">) {
  const { proyecto } = await ejemploDe(params);
  return <TableroDesglose proyecto={proyecto} />;
}
