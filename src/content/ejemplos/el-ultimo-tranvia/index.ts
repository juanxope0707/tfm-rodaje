import type { ProyectoEjemplo } from "../tipos";
import { ANALISIS } from "./analisis";
import { GUION_TRANVIA } from "./guion";
import { PERSONAJES_VISUALES } from "./personajes";
import { CAPITULOS, IMPREVISTOS } from "./presupuesto";
import {
  APARICIONES,
  AVISOS_GUION,
  EQUIPO,
  JORNADAS,
  NECESIDADES,
  ORDEN_AYUDANTE,
  REPARTO,
  SITIOS,
  STORYBOARD,
} from "./produccion";
import VINETAS from "./storyboard.json";

export const EL_ULTIMO_TRANVIA: ProyectoEjemplo = {
  slug: "el-ultimo-tranvia",
  formato: "Cortometraje",
  resumen: "La última noche de una línea de tranvía: tres intérpretes, un tranvía prestado de madrugada y todo un barrio.",
  guion: GUION_TRANVIA,
  analisis: ANALISIS,
  necesidades: NECESIDADES,
  reparto: REPARTO,
  apariciones: APARICIONES,
  equipo: EQUIPO,
  sitios: SITIOS,
  jornadas: JORNADAS,
  ordenAyudante: ORDEN_AYUDANTE,
  avisosGuion: AVISOS_GUION,
  storyboard: STORYBOARD,
  personajes: PERSONAJES_VISUALES,
  vinetas: VINETAS,
  presupuesto: { capitulos: CAPITULOS, imprevistos: IMPREVISTOS },
};
