import type { ProyectoEjemplo } from "../tipos";
import { ANALISIS } from "./analisis";
import { GUION_MAREA_BAJA } from "./guion";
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

export const MAREA_BAJA: ProyectoEjemplo = {
  slug: "marea-baja",
  formato: "Cortometraje",
  resumen: "Una percebeira y su nieta en un puerto gallego: menores, un perro, rocas, lluvia y una barca de noche.",
  guion: GUION_MAREA_BAJA,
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
