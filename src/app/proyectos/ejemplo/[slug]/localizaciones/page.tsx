import { ListaLocalizaciones } from "@/components/proyecto/lista-localizaciones";
import { ejemploDe, tituloDe } from "../ejemplo";

export function generateMetadata({ params }: PageProps<"/proyectos/ejemplo/[slug]/localizaciones">) {
  return tituloDe(params, "Localizaciones");
}

export default async function Localizaciones({ params }: PageProps<"/proyectos/ejemplo/[slug]/localizaciones">) {
  return <ListaLocalizaciones consultas={await ejemploDe(params)} />;
}
