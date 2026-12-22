import { LinkIcon } from "lucide-react";
import type { Metadata } from "next";
import { io } from "next/cache";
import { Suspense } from "react";
import { openCallSheet, type OpenResult } from "@/application/hojas";
import { HojaPersonal } from "@/components/hoja-personal";
import { RepositorioEnlacesSupabase } from "@/infrastructure/supabase/repositorio-enlaces";
import { RepositorioEquipoSupabase } from "@/infrastructure/supabase/repositorio-equipo";
import { RepositorioLugaresSupabase } from "@/infrastructure/supabase/repositorio-lugares";
import { RepositorioNecesidadesSupabase } from "@/infrastructure/supabase/repositorio-necesidades";
import { RepositorioPlanSupabase } from "@/infrastructure/supabase/repositorio-plan";
import { RepositorioProyectosSupabase } from "@/infrastructure/supabase/repositorio-proyectos";
import { claveSecretaConfigurada, supabaseSecreto } from "@/infrastructure/supabase/servidor";
import { tokensNode } from "@/infrastructure/tokens";

// El token va en la URL: que no lo indexen los buscadores ni salga en la cabecera Referer al abrir el mapa.
export const metadata: Metadata = {
  title: "Hoja de rodaje",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default function Pagina({ params }: PageProps<"/hoja/[token]">) {
  return (
    <Suspense fallback={<div className="superficie mx-auto h-[480px] max-w-[720px] animate-pulse opacity-60" />}>
      <Contenido params={params} />
    </Suspense>
  );
}

const MOTIVO: Record<Exclude<OpenResult, { ok: true }>["reason"] | "sin-servidor", { titulo: string; texto: string }> = {
  "no-encontrado": {
    titulo: "Este enlace no abre ninguna hoja",
    texto: "Revisa que esté completo. Si producción ha creado uno nuevo, el anterior deja de servir.",
  },
  caducado: {
    titulo: "Este enlace ha caducado",
    texto: "Las hojas dejan de abrir una semana después del rodaje. Si lo necesitas, pide uno nuevo a producción.",
  },
  revocado: {
    titulo: "Este enlace ya no está activo",
    texto: "Producción lo ha revocado. Pide el enlace nuevo a quien te lo mandó.",
  },
  "sin-servidor": {
    titulo: "Las hojas compartidas no están disponibles",
    texto: "Este servidor no tiene configurado el acceso a las hojas. Pide a producción la hoja impresa o en PDF.",
  },
};

/**
 * Hoja pública de una persona (RF-11, ADR-006, ADR-022). Se abre sin cuenta con el token del enlace: el
 * servidor lo valida, lee con la clave secreta solo el proyecto de ese enlace y enseña solo lo de esa
 * persona. Cualquier fallo enseña el mismo tipo de mensaje, sin datos del proyecto.
 */
async function Contenido({ params }: { params: PageProps<"/hoja/[token]">["params"] }) {
  const { token } = await params;
  if (!claveSecretaConfigurada()) return <Aviso motivo="sin-servidor" />;
  await io(); // la hora de abajo es la de cada visita, no la de la compilación
  const cliente = supabaseSecreto;
  const r = await openCallSheet(
    {
      lookup: new RepositorioEnlacesSupabase(cliente),
      tokens: tokensNode,
      projects: new RepositorioProyectosSupabase(cliente),
      plans: new RepositorioPlanSupabase(cliente),
      needs: new RepositorioNecesidadesSupabase(cliente),
      places: new RepositorioLugaresSupabase(cliente),
      crew: new RepositorioEquipoSupabase(cliente),
    },
    token,
    new Date(),
  );
  return r.ok ? <HojaPersonal hoja={r.sheet} /> : <Aviso motivo={r.reason} />;
}

function Aviso({ motivo }: { motivo: keyof typeof MOTIVO }) {
  const { titulo, texto } = MOTIVO[motivo];
  return (
    <div className="vidrio mx-auto flex max-w-[560px] flex-col items-start gap-3 p-6">
      <LinkIcon aria-hidden className="size-7 text-muted-foreground" />
      <h1 className="titular text-[1.3rem]">{titulo}</h1>
      <p className="text-[15px] text-muted-foreground">{texto}</p>
    </div>
  );
}
