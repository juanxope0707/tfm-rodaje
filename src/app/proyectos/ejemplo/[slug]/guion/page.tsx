import { breakdownScript } from "@/application/analizar-guion";
import { GuionMarcado } from "@/components/proyecto/guion-marcado";
import { ejemploDe, tituloDe } from "../ejemplo";

// Ejemplo estático: la validación de navegación instantánea no aplica (ADR-024).
export const instant = false;

export function generateMetadata({ params }: PageProps<"/proyectos/ejemplo/[slug]/guion">) {
  return tituloDe(params, "Guion");
}

export default async function Guion({ params }: PageProps<"/proyectos/ejemplo/[slug]/guion">) {
  const { proyecto } = await ejemploDe(params);
  const guion = breakdownScript(proyecto.guion);
  return (
    <GuionMarcado
      titulo={guion.title ?? proyecto.analisis.title}
      autor={guion.author}
      escenas={guion.scenes}
      necesidades={proyecto.necesidades}
    />
  );
}
