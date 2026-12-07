import { TableroDesglose } from "@/components/proyecto/tablero-desglose";
import { ejemploDe, tituloDe } from "../ejemplo";

export function generateMetadata({ params }: PageProps<"/proyectos/ejemplo/[slug]/desglose">) {
  return tituloDe(params, "Desglose");
}

export default async function Desglose({ params }: PageProps<"/proyectos/ejemplo/[slug]/desglose">) {
  const { proyecto } = await ejemploDe(params);
  return <TableroDesglose slug={proyecto.slug} />;
}
