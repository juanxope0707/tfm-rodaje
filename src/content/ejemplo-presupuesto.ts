import { DEMO } from "./demo";
import { APARICIONES, EQUIPO, NECESIDADES, REPARTO, type Departamento } from "./ejemplo-produccion";

/**
 * Presupuesto del proyecto de ejemplo (prototipo, ADR-011), por capítulos como un presupuesto de
 * cortometraje. Las cantidades salen del plan y del desglose: jornadas, días de cada intérprete,
 * figuración de las escenas de cada jornada y coste de cada necesidad. Los precios son
 * orientativos de un corto de bajo presupuesto con agua, noche y menores.
 */

export interface LineaPresupuesto {
  id: string;
  concepto: string;
  /** De dónde sale la línea, para poder rastrearla. */
  origen?: string;
  cantidad: number;
  unidad: string;
  precio: number;
  /** Necesidad del desglose a la que corresponde, si la hay ("escena|texto"). */
  necesidad?: string;
}

export interface Capitulo {
  numero: number;
  nombre: string;
  lineas: LineaPresupuesto[];
}

const JORNADAS = DEMO.schedule.length;
const ordenDe = (escenaId: string) => DEMO.scenes.find((e) => e.id === escenaId)?.order;

/** Jornadas en las que sale alguna de las escenas que cumplen la condición. */
function jornadasCon(condicion: (escenaId: string) => boolean): number {
  return DEMO.schedule.filter((d) => d.sceneIds.some(condicion)).length;
}

const jornadasDe = (personaje: string) => jornadasCon((id) => APARICIONES[id]?.includes(personaje) ?? false);

const TARIFA_REPARTO: Record<string, number> = {
  NOA: 250,
  ROSA: 350,
  DIEGO: 200,
  TOMÁS: 300,
  CHUS: 250,
  CARMEN: 200,
  PESCADOR: 120,
  SUBASTADOR: 120,
};

const TARIFA_EQUIPO: Record<string, { dia: number; preparacion?: number }> = {
  "Juan Paraíso": { dia: 0 },
  "Marta Gil": { dia: 150, preparacion: 3 },
  "Teresa Lago": { dia: 120 },
  "Sergio Pardo": { dia: 150, preparacion: 6 },
  "Hugo Serrano": { dia: 90, preparacion: 2 },
  "Xabier Lema": { dia: 220, preparacion: 2 },
  "Lola Méndez": { dia: 250, preparacion: 2 },
  "Pablo Ortiz": { dia: 150 },
  "Dani Rubio": { dia: 130 },
  "Iván Rey": { dia: 200 },
  "Paula Soler": { dia: 150, preparacion: 4 },
  "Nerea Campos": { dia: 120, preparacion: 2 },
  "Alba Ruiz": { dia: 130 },
};

/** Figurantes que pide cada escena, según el desglose (los de la procesión real no se pagan). */
const FIGURANTES: Record<string, { personas: number; quien: string }> = {
  "esc-1": { personas: 3, quien: "viajeros del autobús" },
  "esc-2": { personas: 1, quien: "hombre de la manguera" },
  "esc-6": { personas: 6, quien: "compradores de la lonja" },
  "esc-7": { personas: 4, quien: "pescadores" },
  "esc-9": { personas: 4, quien: "jubilados del tute" },
  "esc-17": { personas: 20, quien: "vecinos en el bar" },
  "esc-23": { personas: 32, quien: "vecinos y dos sanitarios" },
  "esc-25": { personas: 25, quien: "figurantes junto al bote, en la procesión real" },
};

const FIGURACION = DEMO.schedule
  .map((d) => {
    const escenas = d.sceneIds.filter((id) => FIGURANTES[id]);
    return {
      jornada: d.number,
      personas: escenas.reduce((t, id) => t + FIGURANTES[id].personas, 0),
      motivo: escenas.map((id) => `${FIGURANTES[id].personas} ${FIGURANTES[id].quien}`).join(", "),
    };
  })
  .filter((f) => f.personas > 0);

function lineasDeNecesidades(departamentos: Departamento[]): LineaPresupuesto[] {
  return NECESIDADES.filter((n) => departamentos.includes(n.departamento) && n.coste).map((n) => ({
    id: `nec-${n.escenaId}-${n.texto}`,
    concepto: n.texto,
    origen: `Desglose, escena ${ordenDe(n.escenaId)}`,
    cantidad: 1,
    unidad: "ud.",
    precio: n.coste ?? 0,
    necesidad: `${n.escenaId}|${n.texto}`,
  }));
}

const conMenores = jornadasCon((id) => (APARICIONES[id] ?? []).some((p) => REPARTO.find((r) => r.personaje === p)?.menor));
const conPerro = jornadasCon((id) => NECESIDADES.some((n) => n.escenaId === id && n.departamento === "animales"));
const conAgua = jornadasCon((id) => {
  const sitio = DEMO.scenes.find((e) => e.id === id)?.place;
  return sitio === "ROCAS DE PUNTA NEGRA" || sitio === "MAR";
});
const personasPorJornada = EQUIPO.length + REPARTO.filter((r) => !r.soloVoz).length;

export const CAPITULOS: Capitulo[] = [
  {
    numero: 1,
    nombre: "Guion y música",
    lineas: [
      { id: "guion", concepto: "Derechos del guion", origen: "Guion original del director", cantidad: 1, unidad: "ud.", precio: 0 },
      { id: "musica", concepto: "Música original (compositora)", cantidad: 1, unidad: "ud.", precio: 800 },
      ...lineasDeNecesidades(["sonido"]),
    ],
  },
  {
    numero: 2,
    nombre: "Personal artístico",
    lineas: [
      ...REPARTO.filter((r) => !r.soloVoz).map((r) => ({
        id: `rep-${r.numero}`,
        concepto: `${r.nombre} (${r.personaje})`,
        origen: r.menor ? "Plan de rodaje · menor de edad" : "Plan de rodaje: jornadas en las que sale",
        cantidad: jornadasDe(r.personaje),
        unidad: "jornadas",
        precio: TARIFA_REPARTO[r.personaje] ?? 200,
      })),
      ...REPARTO.filter((r) => r.soloVoz).map((r) => ({
        id: `rep-${r.numero}`,
        concepto: `${r.nombre} (${r.personaje}), locución en estudio`,
        origen: "Partes marítimos de las escenas 5, 11 y 24",
        cantidad: 1,
        unidad: "sesión",
        precio: 180,
      })),
      ...lineasDeNecesidades(["reparto"]),
      ...FIGURACION.map((f) => ({
        id: `fig-${f.jornada}`,
        concepto: `Figuración, jornada ${f.jornada}`,
        origen: f.motivo,
        cantidad: f.personas,
        unidad: "personas",
        precio: 30,
      })),
      { id: "tutora", concepto: "Tutora de menores en el set", origen: "Jornadas con Noa o Diego", cantidad: conMenores, unidad: "jornadas", precio: 90 },
      { id: "perro", concepto: "Faro con su adiestradora", origen: "Jornadas en las que sale el perro", cantidad: conPerro, unidad: "jornadas", precio: 220 },
      ...lineasDeNecesidades(["animales"]),
    ],
  },
  {
    numero: 3,
    nombre: "Equipo técnico",
    lineas: EQUIPO.map((m) => {
      const tarifa = TARIFA_EQUIPO[m.nombre] ?? { dia: 120 };
      const dias = JORNADAS + (tarifa.preparacion ?? 0);
      return {
        id: `eq-${m.nombre}`,
        concepto: `${m.puesto} · ${m.nombre}`,
        origen: tarifa.preparacion ? `${JORNADAS} de rodaje y ${tarifa.preparacion} de preparación` : `${JORNADAS} de rodaje`,
        cantidad: dias,
        unidad: "días",
        precio: tarifa.dia,
      };
    }),
  },
  {
    numero: 4,
    nombre: "Escenografía, vestuario y maquillaje",
    lineas: [
      ...lineasDeNecesidades(["decorado", "attrezzo", "vestuario", "maquillaje"]),
      { id: "maq-kit", concepto: "Material de maquillaje y peluquería", cantidad: JORNADAS, unidad: "jornadas", precio: 40 },
    ],
  },
  {
    numero: 5,
    nombre: "Localizaciones y permisos",
    lineas: [
      { id: "loc-casa", concepto: "Casa de Rosa (gratificación a la vecina)", origen: "Cedida", cantidad: 1, unidad: "ud.", precio: 300 },
      { id: "loc-puerto", concepto: "Puerto y lonja (donativo a la cofradía)", cantidad: 1, unidad: "ud.", precio: 250 },
      { id: "loc-bar", concepto: "Bar del puerto (cierre de una tarde)", cantidad: 1, unidad: "ud.", precio: 200 },
      { id: "loc-xunta", concepto: "Permiso de la senda (Red Natura)", cantidad: 1, unidad: "ud.", precio: 90 },
      { id: "loc-capitania", concepto: "Capitanía Marítima y Autoridad Portuaria", cantidad: 1, unidad: "ud.", precio: 150 },
      { id: "loc-plato", concepto: "Plató con pantalla LED", origen: "Escena del coche", cantidad: 1, unidad: "jornada", precio: 900 },
    ],
  },
  {
    numero: 6,
    nombre: "Cámara, luz, vehículos y efectos",
    lineas: [
      { id: "cam", concepto: "Cámara y ópticas", cantidad: JORNADAS, unidad: "jornadas", precio: 550 },
      { id: "luz", concepto: "Iluminación y maquinaria", cantidad: JORNADAS, unidad: "jornadas", precio: 300 },
      { id: "carcasa", concepto: "Carcasa estanca para la cámara", origen: "Jornadas en las rocas o en el mar", cantidad: conAgua, unidad: "jornadas", precio: 120 },
      { id: "dron", concepto: "Dron con piloto", origen: "Storyboard: escenas 1, 14 y 25", cantidad: 1, unidad: "jornada", precio: 400 },
      ...lineasDeNecesidades(["vehiculos", "efectos"]),
      { id: "furgo", concepto: "Furgonetas de producción y combustible", cantidad: JORNADAS, unidad: "días", precio: 150 },
    ],
  },
  {
    numero: 7,
    nombre: "Seguridad y especialistas",
    lineas: [
      ...lineasDeNecesidades(["especialistas"]),
      { id: "socorrista", concepto: "Socorrista acuático", origen: "Jornadas en las rocas o en el mar", cantidad: conAgua, unidad: "jornadas", precio: 180 },
      { id: "lancha-seg", concepto: "Lancha de seguridad con patrón", origen: "Jornadas en las rocas o en el mar", cantidad: conAgua, unidad: "jornadas", precio: 350 },
    ],
  },
  {
    numero: 8,
    nombre: "Comidas y dietas",
    lineas: DEMO.schedule.map((d) => {
      const figurantes = FIGURACION.find((f) => f.jornada === d.number)?.personas ?? 0;
      return {
        id: `cat-${d.number}`,
        concepto: `${d.light === "NOCHE" ? "Cena" : "Catering"}, jornada ${d.number}`,
        origen: `${personasPorJornada} de equipo y reparto y ${figurantes} figurantes`,
        cantidad: personasPorJornada + figurantes,
        unidad: "menús",
        precio: 12,
      };
    }),
  },
  {
    numero: 9,
    nombre: "Posproducción",
    lineas: [
      { id: "post-montaje", concepto: "Sala de montaje", cantidad: 1, unidad: "ud.", precio: 400 },
      { id: "post-color", concepto: "Etalonaje", cantidad: 1, unidad: "ud.", precio: 450 },
      { id: "post-sonido", concepto: "Montaje de sonido y mezcla", cantidad: 1, unidad: "ud.", precio: 600 },
      { id: "post-dcp", concepto: "Copias para festivales (DCP y subtítulos)", cantidad: 1, unidad: "ud.", precio: 300 },
    ],
  },
  {
    numero: 10,
    nombre: "Seguros y gastos generales",
    lineas: [
      { id: "seg-rc", concepto: "Seguro de responsabilidad civil del rodaje", cantidad: 1, unidad: "ud.", precio: 350 },
      { id: "seg-acc", concepto: "Seguro de accidentes para reparto, menores y figuración", cantidad: 1, unidad: "ud.", precio: 280 },
      { id: "seg-mar", concepto: "Seguro de embarcaciones y actividades en el agua", cantidad: 1, unidad: "ud.", precio: 400 },
      { id: "gen-gestoria", concepto: "Gestoría, contratos y permiso de trabajo de menores", cantidad: 1, unidad: "ud.", precio: 250 },
    ],
  },
];

/** Imprevistos sobre el total, como en cualquier presupuesto de producción. */
export const IMPREVISTOS = 0.1;
