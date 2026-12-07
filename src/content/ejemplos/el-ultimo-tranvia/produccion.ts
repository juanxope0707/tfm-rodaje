import {
  necesidad as n,
  type Interprete,
  type Jornada,
  type MiembroEquipo,
  type Necesidad,
  type Plano,
  type SitioReal,
} from "../tipos";

/**
 * Datos de producción de "El último tranvía", escritos a mano sobre su guion (prototipo, ADR-011).
 * Un corto pequeño: tres intérpretes, mucha figuración del barrio y un tranvía prestado de madrugada.
 * Nombres de personas y sitios inventados.
 */

const OK = "conseguido";
const VA = "en-curso";
const NO = "pendiente";

export const NECESIDADES: Necesidad[] = [
  // 1 · Cocina, noche
  n("esc-1", "decorado", "Reloj de pared parado en las 23:40", "El reloj de la pared marca las 23:40", OK),
  n("esc-1", "vestuario", "Uniforme azul de conductora, con dos iguales (Elena)", "uniforme azul de conductora", VA, 180),
  n("esc-1", "attrezzo", "Termo de café, el mismo que va en la bicicleta", "llena un termo de café", OK, 25),
  n("esc-1", "attrezzo", "Teléfono fijo de los años ochenta", "Suena el teléfono fijo", OK),
  n("esc-1", "attrezzo", "Foto enmarcada: Elena joven delante del tranvía amarillo, retocada a partir de una de la actriz", "Mira una foto enmarcada", NO, 60),
  n("esc-1", "sonido", "Voz de Ramón al teléfono: se graba en el set, fuera de cuadro", undefined, NO),

  // 2 · Portón de las cocheras, noche
  n("esc-2", "decorado", "Portón de hierro con una sola farola encendida", "Un portón de hierro iluminado por una sola farola", OK),
  n("esc-2", "attrezzo", "Bicicleta vieja con cesta", "una bicicleta vieja", VA, 80),
  n("esc-2", "vestuario", "Chaleco reflectante (Ramón)", "chaleco reflectante", OK, 15),
  n("esc-2", "attrezzo", "Linterna de mano", "una linterna", OK),
  n("esc-2", "efectos", "Refuerzo de luz dentro de la farola: la de verdad no da para la cámara", undefined, NO),

  // 3 · Oficina de las cocheras, noche
  n("esc-3", "efectos", "Fluorescentes que parpadean, con controlador", "fluorescentes que parpadean", NO, 70),
  n("esc-3", "decorado", "Carteles de horarios antiguos, de diseño propio", "Carteles de horarios antiguos", VA, 90),
  n("esc-3", "attrezzo", "Sobre con la carta del cierre de la línea", "Ramón deja un sobre", OK),
  n("esc-3", "attrezzo", "Llaves del tranvía colgadas en la pared", "Coge las llaves del tranvía", OK),

  // 4 · Dentro del tranvía, noche
  n("esc-4", "vehiculos", "Tranvía histórico de la línea turística, cedido de madrugada", "El tranvía avanza por calles vacías", VA, 1200),
  n("esc-4", "especialistas", "Conductor de la empresa en la cabina: Elena hace como que conduce", undefined, VA),
  n("esc-4", "attrezzo", "Funda de violonchelo", "una funda de violonchelo", OK),

  // 5 · Parada de la plaza, noche
  n("esc-5", "decorado", "Marquesina de la parada, vacía", "La marquesina está vacía", OK),
  n("esc-5", "figuracion", "Veinte vecinos en pijama y abrigo", "un grupo de VECINOS en pijama y abrigo", VA),
  n("esc-5", "attrezzo", "Linternas y bengalas de mano", "linternas y bengalas", NO, 120),
  n("esc-5", "especialistas", "Técnico de pirotecnia para las bengalas, con extintor", undefined, NO, 250),

  // 6 · Dentro del tranvía, noche
  n("esc-6", "figuracion", "Los mismos veinte vecinos dentro del vagón", "Los vecinos llenan el vagón", VA),
  n("esc-6", "attrezzo", "Violonchelo de verdad: Lucía toca", "saca el violonchelo de la funda", OK),
  n("esc-6", "sonido", "Pieza de violonchelo grabada antes, para reproducirla en el set", undefined, NO, 300),

  // 7 · Bar, mañana
  n("esc-7", "decorado", "Televisor encendido con un informativo de la mañana", "el televisor encendido", NO),
  n("esc-7", "attrezzo", "Café y tostadas para varias tomas", "desayunan café y tostadas", OK, 20),
  n("esc-7", "attrezzo", "Periódico con la foto del vagón lleno en portada, de diseño propio", "En la portada, una foto del vagón lleno de gente", NO, 60),
  n("esc-7", "figuracion", "Camarero y dos clientes en la barra", undefined, OK),

  // 8 · Parada de la plaza, día
  n("esc-8", "figuracion", "Dos operarios con mono de trabajo", "Dos operarios desmontan el cartel", OK),
  n("esc-8", "decorado", "Cartel de la parada que se pueda desmontar", "el cartel de la parada", VA, 150),
  n("esc-8", "attrezzo", "Carpeta llena de firmas y megáfono", "una carpeta llena de firmas y un megáfono", OK, 35),

  // 9 · Dormitorio, día
  n("esc-9", "vestuario", "El uniforme de la noche, arrugado: Elena duerme vestida", "Elena duerme vestida", OK),
  n("esc-9", "attrezzo", "Móvil que vibra en la mesilla", "Su móvil vibra sin parar", OK),
  n("esc-9", "efectos", "Avisos en la pantalla del móvil, compuestos en posproducción", undefined, NO),

  // 10 · Portón de las cocheras, día
  n("esc-10", "figuracion", "Cien vecinos con pancartas: convocatoria abierta en el barrio", "cientos de vecinos con pancartas", VA),
  n("esc-10", "attrezzo", "Pancartas hechas a mano por los propios vecinos", undefined, NO, 80),
  n("esc-10", "vehiculos", "Tranvía amarillo asomando por el portón", "la cabina del tranvía amarillo", OK),
  n("esc-10", "vestuario", "Gorra de conductora (Elena)", "Elena se pone la gorra", OK, 30),
];

export const REPARTO: Interprete[] = [
  { numero: 1, personaje: "ELENA", nombre: "Pilar Arrieta", preparacion: 60 },
  { numero: 2, personaje: "RAMÓN", nombre: "Julián Bermejo", preparacion: 40 },
  { numero: 3, personaje: "LUCÍA", nombre: "Irene Salas", preparacion: 30 },
];

/** En la 1 Ramón solo es la voz del teléfono; en la 5, la 7 y la 10 hay quien sale sin hablar. */
export const APARICIONES: Record<string, string[]> = {
  "esc-1": ["ELENA"],
  "esc-2": ["ELENA", "RAMÓN"],
  "esc-3": ["ELENA", "RAMÓN"],
  "esc-4": ["ELENA", "LUCÍA"],
  "esc-5": ["ELENA", "LUCÍA"],
  "esc-6": ["ELENA", "LUCÍA"],
  "esc-7": ["ELENA", "RAMÓN"],
  "esc-8": ["LUCÍA"],
  "esc-9": ["ELENA"],
  "esc-10": ["ELENA", "RAMÓN"],
};

export const EQUIPO: MiembroEquipo[] = [
  { nombre: "Juan Paraíso", puesto: "Dirección", area: "Dirección" },
  { nombre: "Clara Viñas", puesto: "Ayudante de dirección", area: "Dirección" },
  { nombre: "Rubén Calvo", puesto: "Producción", area: "Producción" },
  { nombre: "Ainhoa Prieto", puesto: "Dirección de fotografía", area: "Cámara" },
  { nombre: "Marcos Lleó", puesto: "Eléctrico y maquinista", area: "Cámara" },
  { nombre: "Sara Quintana", puesto: "Sonido directo", area: "Sonido" },
  { nombre: "Elisa Ferrer", puesto: "Arte y vestuario", area: "Arte" },
  { nombre: "Nuria Bosch", puesto: "Maquillaje y peluquería", area: "Vestuario y maquillaje" },
];

export const SITIOS: SitioReal[] = [
  {
    sitio: "CASA DE ELENA",
    lugar: "Piso de una vecina, cocina y dormitorio",
    zona: "Barrio de la Estación",
    permiso: "concedido",
    notas: "Cuarto sin ascensor: el material sube por la escalera. Las ventanas se tapan para que la cocina sea de noche aunque fuera no lo sea.",
  },
  {
    sitio: "COCHERAS DEL TRANVÍA",
    lugar: "Cocheras de la empresa municipal de transportes",
    zona: "Polígono norte",
    permiso: "solicitado",
    notas: "Con un responsable de seguridad de la empresa en todo momento. Hay catenaria con tensión: nadie toca nada sin su permiso.",
  },
  {
    sitio: "TRANVÍA",
    lugar: "Tranvía histórico de la línea turística, con su conductor",
    zona: "Recorrido del casco antiguo",
    permiso: "solicitado",
    notas: "La empresa lo cede de 1:00 a 5:00. La vuelta dura 20 minutos: cada toma larga tiene que caber en una vuelta.",
  },
  {
    sitio: "PARADA DE LA PLAZA",
    lugar: "Parada de la plaza del Mercado",
    zona: "Casco antiguo",
    permiso: "pendiente",
    notas: "Vía pública: permiso de rodaje del ayuntamiento, policía local para cortar el paso y aviso a los vecinos por las bengalas.",
  },
  {
    sitio: "BAR EL FARO",
    lugar: "Bar de barrio",
    zona: "Barrio de la Estación",
    permiso: "concedido",
    notas: "Abre a las 7:00. Se rueda de 8:30 a 11:00 con el bar cerrado al público y se le paga la caja de esas horas.",
  },
];

export const JORNADAS: Jornada[] = [
  { numero: 1, fecha: "2027-03-06", citacion: "07:30", inicio: "08:30", amanecer: "07:44", atardecer: "19:09" },
  { numero: 2, fecha: "2027-03-07", citacion: "07:30", inicio: "08:30", amanecer: "07:42", atardecer: "19:10" },
  { numero: 3, fecha: "2027-03-12", citacion: "20:00", inicio: "21:00", amanecer: "07:34", atardecer: "19:16" },
  { numero: 4, fecha: "2027-03-13", citacion: "23:30", inicio: "01:00", amanecer: "07:32", atardecer: "19:17" },
];

/** En la jornada 4 la plaza va antes: las bengalas no pueden esperar a que el tranvía acabe su vuelta. */
export const ORDEN_AYUDANTE: Record<number, string[]> = {
  4: ["esc-5", "esc-4", "esc-6"],
};

export const AVISOS_GUION = [
  "El tranvía solo se puede rodar de madrugada y con el conductor de la empresa: las escenas 4 y 6 van en la misma jornada.",
  "Bengalas en la vía pública (escena 5): técnico de pirotecnia, permiso del ayuntamiento y aviso a los vecinos.",
  "Mucha figuración para un corto (escenas 5, 6 y 10): convocatoria en el barrio con tiempo.",
];

export const STORYBOARD: Plano[] = [
  { escenaId: "esc-1", tipo: "PD", descripcion: "El reloj de la pared: las 23:40." },
  { escenaId: "esc-1", tipo: "PM", descripcion: "Elena coge el teléfono sin mirar, con el termo en la otra mano.", movimiento: "Fijo" },
  { escenaId: "esc-2", tipo: "PG", descripcion: "El portón de hierro bajo la única farola. Llega la bicicleta.", movimiento: "Fijo" },
  { escenaId: "esc-2", tipo: "CP", descripcion: "Ramón abre el portón con la linterna en la mano." },
  { escenaId: "esc-3", tipo: "PD", descripcion: "El sobre encima de la mesa, sin abrir." },
  { escenaId: "esc-3", tipo: "PM", descripcion: "Elena descuelga las llaves del tranvía de la pared." },
  { escenaId: "esc-4", tipo: "PG", descripcion: "El tranvía cruza calles vacías.", movimiento: "Travelling desde un coche" },
  { escenaId: "esc-4", tipo: "PP", descripcion: "Lucía mira por la ventanilla, con la funda al lado." },
  { escenaId: "esc-5", tipo: "PG", descripcion: "Los vecinos cruzan la plaza corriendo con bengalas.", movimiento: "Grúa" },
  { escenaId: "esc-6", tipo: "PM", descripcion: "Lucía toca el violonchelo en el pasillo lleno de vecinos.", movimiento: "Cámara en mano" },
  { escenaId: "esc-6", tipo: "PP", descripcion: "Elena sonríe por primera vez." },
  { escenaId: "esc-7", tipo: "PD", descripcion: "La portada del periódico: el vagón lleno de gente." },
  { escenaId: "esc-7", tipo: "PM", descripcion: "Elena y Ramón en la barra, con el periódico entre los dos." },
  { escenaId: "esc-8", tipo: "PA", descripcion: "Lucía llega con la carpeta y el megáfono; los operarios se paran." },
  { escenaId: "esc-9", tipo: "PD", descripcion: "El móvil vibra sin parar en la mesilla." },
  { escenaId: "esc-10", tipo: "PG", descripcion: "Cientos de vecinos con pancartas delante del portón.", movimiento: "Dron" },
  { escenaId: "esc-10", tipo: "PP", descripcion: "Elena se pone la gorra." },
];
