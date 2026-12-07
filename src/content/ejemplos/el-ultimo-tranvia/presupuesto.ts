import type { Capitulo, Departamento, LineaPresupuesto } from "../tipos";
import { ANALISIS } from "./analisis";
import { APARICIONES, EQUIPO, NECESIDADES, REPARTO } from "./produccion";

/**
 * Presupuesto de "El último tranvía" (prototipo, ADR-011). Las cantidades salen del plan y del
 * desglose, como en el otro ejemplo. Precios orientativos de un corto urbano de muy bajo presupuesto:
 * el equipo cobra poco, el gasto grande es el tranvía y la figuración del barrio va sin pagar.
 */

const JORNADAS = ANALISIS.schedule.length;
const ordenDe = (escenaId: string) => ANALISIS.scenes.find((e) => e.id === escenaId)?.order;

const jornadasDe = (personaje: string) =>
  ANALISIS.schedule.filter((d) => d.sceneIds.some((id) => APARICIONES[id]?.includes(personaje))).length;

const TARIFA_REPARTO: Record<string, number> = { ELENA: 250, RAMÓN: 200, LUCÍA: 180 };
const TARIFA_EQUIPO: Record<string, number> = {
  "Juan Paraíso": 0,
  "Clara Viñas": 120,
  "Rubén Calvo": 120,
  "Ainhoa Prieto": 200,
  "Marcos Lleó": 110,
  "Sara Quintana": 150,
  "Elisa Ferrer": 110,
  "Nuria Bosch": 100,
};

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

const personasPorJornada = EQUIPO.length + REPARTO.length;

export const CAPITULOS: Capitulo[] = [
  {
    numero: 1,
    nombre: "Guion y música",
    lineas: [
      { id: "guion", concepto: "Derechos del guion", origen: "Guion original del director", cantidad: 1, unidad: "ud.", precio: 0 },
      { id: "musica", concepto: "Pieza para violonchelo (composición)", origen: "Escena 6", cantidad: 1, unidad: "ud.", precio: 400 },
      ...lineasDeNecesidades(["sonido"]),
    ],
  },
  {
    numero: 2,
    nombre: "Personal artístico",
    lineas: [
      ...REPARTO.map((r) => ({
        id: `rep-${r.numero}`,
        concepto: `${r.nombre} (${r.personaje})`,
        origen: "Plan de rodaje: jornadas en las que sale",
        cantidad: jornadasDe(r.personaje),
        unidad: "jornadas",
        precio: TARIFA_REPARTO[r.personaje] ?? 150,
      })),
      { id: "fig", concepto: "Figuración del barrio (voluntaria)", origen: "Escenas 5, 6 y 10", cantidad: 1, unidad: "ud.", precio: 0 },
    ],
  },
  {
    numero: 3,
    nombre: "Equipo técnico",
    lineas: EQUIPO.map((m) => ({
      id: `eq-${m.nombre}`,
      concepto: `${m.puesto} · ${m.nombre}`,
      origen: `${JORNADAS} de rodaje`,
      cantidad: JORNADAS,
      unidad: "días",
      precio: TARIFA_EQUIPO[m.nombre] ?? 100,
    })),
  },
  {
    numero: 4,
    nombre: "Escenografía, vestuario y maquillaje",
    lineas: lineasDeNecesidades(["decorado", "attrezzo", "vestuario", "maquillaje"]),
  },
  {
    numero: 5,
    nombre: "Localizaciones y permisos",
    lineas: [
      { id: "loc-piso", concepto: "Piso de la vecina (gratificación)", cantidad: 1, unidad: "ud.", precio: 200 },
      { id: "loc-bar", concepto: "Bar El Faro (caja de la mañana)", cantidad: 1, unidad: "ud.", precio: 250 },
      { id: "loc-ayto", concepto: "Permiso de rodaje en vía pública", origen: "Parada de la plaza", cantidad: 1, unidad: "ud.", precio: 120 },
      { id: "loc-empresa", concepto: "Cocheras y responsable de seguridad de la empresa", cantidad: 2, unidad: "jornadas", precio: 150 },
    ],
  },
  {
    numero: 6,
    nombre: "Cámara, luz, vehículos y efectos",
    lineas: [
      { id: "cam", concepto: "Cámara y ópticas", cantidad: JORNADAS, unidad: "jornadas", precio: 400 },
      { id: "luz", concepto: "Iluminación y maquinaria", cantidad: JORNADAS, unidad: "jornadas", precio: 220 },
      { id: "dron", concepto: "Dron con piloto", origen: "Storyboard: escena 10", cantidad: 1, unidad: "jornada", precio: 350 },
      ...lineasDeNecesidades(["vehiculos", "efectos", "especialistas"]),
      { id: "furgo", concepto: "Furgoneta de producción y combustible", cantidad: JORNADAS, unidad: "días", precio: 110 },
    ],
  },
  {
    numero: 7,
    nombre: "Comidas y dietas",
    lineas: ANALISIS.schedule.map((d) => ({
      id: `cat-${d.number}`,
      concepto: `${d.light === "NOCHE" ? "Cena" : "Catering"}, jornada ${d.number}`,
      origen: `${personasPorJornada} de equipo y reparto`,
      cantidad: personasPorJornada,
      unidad: "menús",
      precio: 11,
    })),
  },
  {
    numero: 8,
    nombre: "Posproducción, seguros y gastos",
    lineas: [
      { id: "post-montaje", concepto: "Montaje, etalonaje y mezcla", cantidad: 1, unidad: "ud.", precio: 700 },
      { id: "seg-rc", concepto: "Seguro de responsabilidad civil del rodaje", cantidad: 1, unidad: "ud.", precio: 250 },
      { id: "seg-acc", concepto: "Seguro de accidentes para reparto y figuración", cantidad: 1, unidad: "ud.", precio: 180 },
    ],
  },
];

export const IMPREVISTOS = 0.1;
