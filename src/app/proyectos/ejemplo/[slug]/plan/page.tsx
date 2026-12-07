import { TableroPlan } from "@/components/proyecto/tablero-plan";
import { ejemploDe, tituloDe } from "../ejemplo";

export function generateMetadata({ params }: PageProps<"/proyectos/ejemplo/[slug]/plan">) {
  return tituloDe(params, "Plan de rodaje");
}

export default async function Plan({ params }: PageProps<"/proyectos/ejemplo/[slug]/plan">) {
  const { proyecto } = await ejemploDe(params);
  return <TableroPlan slug={proyecto.slug} />;
}
