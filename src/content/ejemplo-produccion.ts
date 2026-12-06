/**
 * Datos de producción del proyecto de ejemplo (prototipo, ADR-011). Lo que en un proyecto real
 * sale de la IA (necesidades sugeridas, apariciones, storyboard) o lo rellena el equipo (reparto,
 * sitios reales, fechas, costes) está aquí escrito a mano sobre el guion de Marea baja.
 * Nombres de personas y sitios inventados.
 */

export type Departamento =
  | "reparto"
  | "figuracion"
  | "especialistas"
  | "animales"
  | "vestuario"
  | "maquillaje"
  | "attrezzo"
  | "decorado"
  | "vehiculos"
  | "efectos"
  | "sonido";

/** Colores del desglose clásico: cada departamento se subraya con el suyo en el guion. */
export const DEPARTAMENTOS: Record<Departamento, { nombre: string; color: string }> = {
  reparto: { nombre: "Reparto", color: "#e5484d" },
  figuracion: { nombre: "Figuración", color: "#30a46c" },
  especialistas: { nombre: "Especialistas y seguridad", color: "#d6409f" },
  animales: { nombre: "Animales", color: "#86592d" },
  vestuario: { nombre: "Vestuario", color: "#f59e0b" },
  maquillaje: { nombre: "Maquillaje y peluquería", color: "#e93d82" },
  attrezzo: { nombre: "Attrezzo", color: "#8e4ec6" },
  decorado: { nombre: "Decorado", color: "#12a594" },
  vehiculos: { nombre: "Vehículos y barcos", color: "#f76b15" },
  efectos: { nombre: "Efectos e iluminación", color: "#0090ff" },
  sonido: { nombre: "Sonido y música", color: "#a18072" },
};

export type EstadoNecesidad = "pendiente" | "en-curso" | "conseguido";

export interface Necesidad {
  escenaId: string;
  departamento: Departamento;
  texto: string;
  /** "guion": lo dice el texto. "ia": lo propone la IA porque la escena lo pide sin decirlo. */
  origen: "guion" | "ia";
  /** Frase exacta del guion de la que sale, para marcarla en el texto. */
  cita?: string;
  estado: EstadoNecesidad;
  /** Coste previsto en euros, si cuesta dinero. Pasa al presupuesto. */
  coste?: number;
}

const n = (
  escenaId: string,
  departamento: Departamento,
  texto: string,
  cita: string | undefined,
  estado: EstadoNecesidad = "pendiente",
  coste?: number,
): Necesidad => ({
  escenaId,
  departamento,
  texto,
  origen: cita ? "guion" : "ia",
  ...(cita ? { cita } : {}),
  estado,
  ...(coste ? { coste } : {}),
});

const OK = "conseguido";
const VA = "en-curso";
const NO = "pendiente";

export const NECESIDADES: Necesidad[] = [
  // 1 · Autobús
  n("esc-1", "vehiculos", "Autobús de línea con conductor, media mañana", "Un autobús de línea casi vacío baja por una carretera de curvas", VA, 450),
  n("esc-1", "vestuario", "Sudadera con capucha y cascos grandes (Noa)", "cascos grandes y sudadera con capucha", OK, 40),
  n("esc-1", "attrezzo", "Maleta de ruedas con etiqueta de cartón escrita a mano", "Una maleta de ruedas", OK),
  n("esc-1", "attrezzo", "Móvil de Noa, con dos iguales: uno se pierde en el mar", "sujeta el móvil con las dos manos", VA, 90),
  n("esc-1", "efectos", "Mensajes en la pantalla del móvil, compuestos en posproducción", "el último mensaje que llegó", NO),
  n("esc-1", "figuracion", "Tres viajeros en el autobús", undefined, OK),

  // 2 · Parada del autobús
  n("esc-2", "decorado", "Marquesina oxidada", "una marquesina oxidada", OK),
  n("esc-2", "animales", "Faro: perro de aguas negro, con adiestradora en el set", "Un perro de aguas negro", VA),
  n("esc-2", "maquillaje", "Pelo de Faro apelmazado de sal (gel apto para perros)", "con el pelo apelmazado de sal", NO, 15),
  n("esc-2", "figuracion", "Hombre que baldea la lonja", "un hombre que baldea la lonja con una manguera", OK),
  n("esc-2", "vestuario", "Delantal y trapo al hombro (Chus)", "delantal y un trapo al hombro", OK, 20),
  n("esc-2", "attrezzo", "Llavero con boya de corcho", "un llavero con una boya de corcho", OK, 8),
  n("esc-2", "sonido", "Ambiente de puerto y gaviotas, grabado aparte", "Gaviotas.", NO),

  // 3 · Rocas, Rosa sola
  n("esc-3", "vestuario", "Neopreno gastado (Rosa), con otro igual para su doble", "traje de neopreno gastado", VA, 220),
  n("esc-3", "vestuario", "Casco de escalada rojo", "casco de escalada rojo", OK, 45),
  n("esc-3", "attrezzo", "Rasqueta de hierro, y otra de goma para las tomas de riesgo", "una rasqueta de hierro", VA, 35),
  n("esc-3", "attrezzo", "Redeña, la red pequeña del percebe", "la redeña", OK, 25),
  n("esc-3", "attrezzo", "Percebe fresco pegado a la roca para la toma (3 kg)", "una piña de percebes", NO, 180),
  n("esc-3", "attrezzo", "Reloj de submarinismo", "reloj de submarinismo", OK),
  n("esc-3", "especialistas", "Doble de Rosa para la ola que la cubre", "La ola siguiente la cubre entera", VA, 350),
  n("esc-3", "especialistas", "Cuerda de vida anclada y socorrista acuático en el agua", "una cuerda atada a la cintura", VA),

  // 4 · Cocina, llegada
  n("esc-4", "decorado", "Tabla de mareas con las bajamares en rojo (sale también en 16 y 24)", "una tabla de mareas de papel", OK, 10),
  n("esc-4", "decorado", "Calendario de la cofradía de pescadores", "un calendario de la cofradía de pescadores", OK),
  n("esc-4", "decorado", "Mesa de formica", "una mesa de formica", OK),
  n("esc-4", "attrezzo", "Percebes en el fregadero, los mismos de la escena 3", "Un montón de percebes", NO),
  n("esc-4", "maquillaje", "Rosa mojada: pelo y neopreno húmedos, en continuidad con la 3", "todavía con el neopreno puesto", NO),
  n("esc-4", "animales", "Faro tumbado a los pies de Noa", "Faro, tumbado a sus pies", VA),

  // 5 · Cuarto de Noa, noche
  n("esc-5", "decorado", "Pósteres de grupos de los noventa, de diseño propio", "Pósteres de grupos de los noventa", NO, 60),
  n("esc-5", "decorado", "Copa de una regata de traineras", "Una copa de una regata de traineras", OK),
  n("esc-5", "decorado", "Colcha de ganchillo", "colcha de ganchillo", OK),
  n("esc-5", "attrezzo", "Foto enmarcada: Tomás a los 14 con Rosa y Manuel en el bote azul", "una foto enmarcada", VA, 40),
  n("esc-5", "reparto", "Niño de 14 años, actriz joven y hombre con barba para la foto (sesión previa)", undefined, NO, 150),
  n("esc-5", "sonido", "Parte marítimo por la radio y buzón de voz de Tomás, grabados antes", "el sonido de una radio", NO),

  // 6 · Lonja
  n("esc-6", "decorado", "Pantalla de subasta con los precios bajando", "una pantalla electrónica con precios que bajan segundo a segundo", VA),
  n("esc-6", "figuracion", "Seis compradores con chaleco (los de verdad, con cesión de imagen)", "Media docena de compradores con chaleco", VA),
  n("esc-6", "attrezzo", "Mandos de puja", "mando en mano", OK),
  n("esc-6", "attrezzo", "Cajas de pescado con hielo", "Cajas de pescado alineadas en una cinta", OK),
  n("esc-6", "attrezzo", "Carretilla y cajas de hielo (Diego)", "carga cajas de hielo en una carretilla", OK),
  n("esc-6", "vestuario", "Camiseta de fútbol sin escudo real y botas de agua (Diego)", "camiseta de un equipo de fútbol y botas de agua", OK, 35),
  n("esc-6", "sonido", "Pitido de la subasta", "Un pitido.", OK),

  // 7 · Muelle
  n("esc-7", "decorado", "Redes amontonadas al sol", "Redes amontonadas al sol", OK),
  n("esc-7", "attrezzo", "Sedal enrollado en una lata", "un sedal enrollado en una lata", OK, 6),
  n("esc-7", "efectos", "O Corvo al fondo: roca real o extensión digital", "una piedra negra con forma de cabeza de pájaro", NO, 250),
  n("esc-7", "figuracion", "Cuatro pescadores en las barcas del fondo", undefined, VA),

  // 8 · Faro
  n("esc-8", "efectos", "Hora mágica: 40 minutos útiles antes de la puesta de sol", "El sol cae sobre el mar, naranja", NO),
  n("esc-8", "efectos", "Historia de las amigas en la piscina, grabada antes", "Una historia de sus amigas en una piscina de la ciudad", NO),
  n("esc-8", "animales", "Faro tumbado entre los dos", "Faro, el perro, tumbado entre los dos", VA),
  n("esc-8", "efectos", "Farolas del puerto encendiéndose una a una (con el ayuntamiento)", "se encienden las farolas una a una", NO),

  // 9 · Bar, noche
  n("esc-9", "figuracion", "Cuatro jubilados jugando al tute", "Cuatro JUBILADOS juegan al tute", OK),
  n("esc-9", "attrezzo", "Baraja española", "dando golpes con las cartas", OK),
  n("esc-9", "decorado", "Redes y boya colgadas del techo", "Redes y una boya colgadas del techo", OK),
  n("esc-9", "decorado", "Televisor con un partido grabado por nosotros (sin derechos)", "un televisor con el fútbol sin sonido", NO, 40),
  n("esc-9", "attrezzo", "Café con coñac (té frío para las tomas)", "un café con un chorro de coñac", OK),

  // 10 · Rocas, Rosa enseña a Noa
  n("esc-10", "especialistas", "Argolla y cuerda de vida revisadas por el coordinador de seguridad", "una argolla de hierro clavada en la roca", VA),
  n("esc-10", "especialistas", "Menor en las rocas: zona baja y protegida, tutora y socorrista", undefined, VA),
  n("esc-10", "vestuario", "Casco grande y neopreno viejo arremangado (Noa)", "un neopreno viejo arremangado en las muñecas", OK, 120),
  n("esc-10", "maquillaje", "Corte en la palma con sangre (prótesis y sangre de maquillaje)", "Se corta en la palma", NO, 30),
  n("esc-10", "maquillaje", "Cicatrices blancas finas en las manos de Rosa, toda la película", "las manos llenas de cicatrices blancas", VA, 60),

  // 11 · Cocina, noche
  n("esc-11", "attrezzo", "Olla grande, sal gorda y laurel", "Una olla grande hierve en el fuego", OK),
  n("esc-11", "attrezzo", "Percebes cocidos para comer en varias tomas (2 kg)", "los echa en una fuente", NO, 120),
  n("esc-11", "maquillaje", "Mano vendada de Noa, en continuidad con la 10", "con la mano vendada", NO),
  n("esc-11", "attrezzo", "Radio antigua en el aparador", "enciende la radio", OK, 25),
  n("esc-11", "sonido", "Parte marítimo con el aviso naranja, grabado con el locutor", undefined, NO),

  // 12 · Videollamada
  n("esc-12", "efectos", "Videollamada que se congela: grabar a Tomás antes y componerla", "Videollamada.", NO, 150),
  n("esc-12", "decorado", "Piso de Tomás con cajas de mudanza, para la videollamada", "un piso medio vacío lleno de cajas de mudanza", NO),
  n("esc-12", "vestuario", "Camisa de trabajo (Tomás)", "camisa de trabajo", OK),
  n("esc-12", "efectos", "Chat con Diego en pantalla, compuesto en posproducción", "Abre el chat de Diego", NO),

  // 13 · Porche
  n("esc-13", "decorado", "Porche cerrado con cristales y clavos para el equipo", "Un porche cerrado con cristales", OK),
  n("esc-13", "attrezzo", "Segundo neopreno y segundo casco colgados", "dos neoprenos, dos cascos", VA),
  n("esc-13", "attrezzo", "Cuerdas enrolladas", "cuerdas enrolladas", OK),
  n("esc-13", "animales", "Faro se levanta de la manta y sigue a Noa (acción entrenada)", "Faro la mira desde su manta", NO),

  // 14 · Sendero
  n("esc-14", "efectos", "Viento que aplasta la hierba: ventilador grande si no sopla", "El viento aplasta la hierba", NO, 180),
  n("esc-14", "efectos", "Cielo que se cierra: rodar con nubes o ajustar en el etalonaje", "se ha ido cerrando hacia el oeste", NO),
  n("esc-14", "attrezzo", "Mochila de Diego", "con una mochila", OK),
  n("esc-14", "especialistas", "Borde del acantilado: línea de seguridad a tres metros", undefined, VA),

  // 15 · O Corvo, día
  n("esc-15", "decorado", "Paso de rocas y pozas: rodar en la bajamar de marea viva", "un paso de rocas resbaladizas", VA),
  n("esc-15", "attrezzo", "Piñas de percebe grandes pegadas a la roca (reales y falsas)", "Piñas enteras, del tamaño de un puño", NO, 220),
  n("esc-15", "efectos", "Móvil que sale volando: móvil falso y plano de inserto", "El móvil sale volando del neopreno", NO),
  n("esc-15", "especialistas", "Dobles de Noa y Diego para la ola y la caída", "rompe contra la roca y la tira de espaldas", VA, 600),
  n("esc-15", "especialistas", "Caída de Diego en las algas (especialista)", "resbala en las algas y cae mal", VA),
  n("esc-15", "animales", "Faro ladra y sale corriendo hacia el pueblo", "Faro ladra, corre de un lado a otro", NO),
  n("esc-15", "efectos", "El mar cubre el paso: marea real acelerada", "ahora entra el mar, blanco de espuma", NO),

  // 16 · Cocina, atardecer
  n("esc-16", "efectos", "Lluvia en los cristales con barra de lluvia", "La lluvia empieza a golpear los cristales", NO, 200),
  n("esc-16", "efectos", "Luz gris de tormenta: tapar el sol y enfriar la luz", "La luz ha cambiado: gris, de tormenta", NO),
  n("esc-16", "attrezzo", "Reloj de cocina en las ocho menos veinte", "el reloj de la cocina", OK),
  n("esc-16", "animales", "Faro empapado y con arena, que araña la puerta", "Faro entra empapado, cubierto de arena", NO),
  n("esc-16", "vestuario", "Chubasquero de Rosa", "Rosa coge un chubasquero del perchero", OK, 30),

  // 17 · Bar, atardecer
  n("esc-17", "figuracion", "Bar lleno: veinte vecinos refugiados de la lluvia", "El bar está lleno", VA),
  n("esc-17", "vestuario", "Chubasquero amarillo (Carmen)", "un chubasquero amarillo", OK, 30),
  n("esc-17", "vestuario", "Ropa empapada de Rosa, con dos mudas iguales", "Entra Rosa, empapada", NO, 60),
  n("esc-17", "attrezzo", "Teléfono del bar", "Chus ya tiene el teléfono en la oreja", OK),
  n("esc-17", "efectos", "Lluvia fuera, en la puerta y la ventana", undefined, NO),

  // 18 · O Corvo, noche
  n("esc-18", "efectos", "Lluvia de lado: torres de lluvia y ventilador", "Llueve de lado", NO, 600),
  n("esc-18", "efectos", "Olas que rompen contra la roca: cañones de agua", "Las olas rompen contra la roca", NO, 500),
  n("esc-18", "efectos", "Luz de luna desde una grúa", undefined, NO, 300),
  n("esc-18", "maquillaje", "Tobillo hinchado (Diego)", "Diego tiene el tobillo hinchado", NO, 25),
  n("esc-18", "especialistas", "Recrear O Corvo en una roca baja y segura, nunca en la real", undefined, VA),
  n("esc-18", "especialistas", "Menores mojados de noche: dos horas como máximo y trajes térmicos", undefined, NO, 160),

  // 19 · Muelle, salida del bote
  n("esc-19", "vehiculos", "Bote de madera azul con motor fuera borda, el de la foto", "un bote de madera azul, viejo, con motor fuera borda", VA, 400),
  n("esc-19", "efectos", "Lluvia sobre el muelle", "La lluvia barre el muelle", NO),
  n("esc-19", "attrezzo", "Foco de mano, cuerda y aro salvavidas", "un foco de mano y una cuerda con un aro salvavidas", OK, 40),
  n("esc-19", "efectos", "Humo del motor al arrancar", "El motor arranca con una nube de humo", NO),

  // 20 · Coche de Tomás
  n("esc-20", "vehiculos", "Coche de Tomás en plató, con pantalla LED", "El limpiaparabrisas a toda velocidad", VA, 700),
  n("esc-20", "efectos", "Lluvia y luces de camiones en la pantalla", "Las luces de los camiones, borrosas en la lluvia", NO),
  n("esc-20", "efectos", "Cartel azul de carretera, añadido en posproducción", "Un cartel azul pasa a su lado", NO),
  n("esc-20", "sonido", "Voz de Carmen por el manos libres, grabada en directo fuera de cuadro", "el móvil en manos libres", NO),

  // 21 · Bote en el mar
  n("esc-21", "especialistas", "Patrón profesional en el bote y dobles de Rosa y Chus", "Olas de tres metros", VA, 450),
  n("esc-21", "vehiculos", "Lancha de seguridad y lancha de cámara", undefined, VA, 600),
  n("esc-21", "efectos", "Foco que barre el mar", "barre el mar con el foco", NO),
  n("esc-21", "efectos", "Olas de tres metros: mar tranquila en rodaje y olas en posproducción", undefined, NO, 900),
  n("esc-21", "efectos", "Reflectante del casco de Noa brillando a lo lejos", "el reflectante del casco de Noa", NO),

  // 22 · Rescate
  n("esc-22", "efectos", "La séptima ola: volteo de agua de 2.000 litros", "La séptima llega enorme", NO, 450),
  n("esc-22", "especialistas", "Caída de Noa al agua: especialista y equipo de rescate en el agua", "Cae al agua, entre la roca y el bote", VA),
  n("esc-22", "especialistas", "Rosa saca a Noa: plano corto con las actrices y general con dobles", "saca a Noa del pelo y del neopreno", NO),
  n("esc-22", "vehiculos", "Bote azul junto a la roca, sujeto con cabos fuera de cuadro", undefined, NO),

  // 23 · Muelle, llegada
  n("esc-23", "vehiculos", "Ambulancia y coche de la Guardia Civil, con permiso", "Una ambulancia, un coche de la Guardia Civil", VA, 300),
  n("esc-23", "figuracion", "Medio pueblo bajo la lluvia: treinta vecinos con paraguas y linternas", "Medio pueblo en el muelle", VA),
  n("esc-23", "figuracion", "Dos sanitarios", "Dos SANITARIOS", OK),
  n("esc-23", "attrezzo", "Manta térmica dorada", "una manta térmica dorada", OK, 5),
  n("esc-23", "attrezzo", "Camilla", "una camilla", OK),
  n("esc-23", "maquillaje", "Cortes en la cara de Rosa", "Rosa tiene la cara cortada", NO, 25),
  n("esc-23", "efectos", "Luces azules y naranjas de emergencia", "Luces azules y naranjas", NO),
  n("esc-23", "vehiculos", "Coche de Tomás que frena en el muelle", "Un coche frena en seco", OK),

  // 24 · Cocina, amanecer
  n("esc-24", "efectos", "Luz azul de amanecer: rodar en la hora azul o recrearla", "La luz azul del amanecer", NO),
  n("esc-24", "maquillaje", "Apósito en la frente y mano vendada (Noa)", "un apósito en la frente", NO, 10),
  n("esc-24", "maquillaje", "Ojeras de no haber dormido", "Nadie ha dormido", NO),
  n("esc-24", "attrezzo", "Tazas de café con leche", "tazas de café con leche", OK),
  n("esc-24", "attrezzo", "Bolígrafo rojo y la tabla de mareas descolgada", "descuelga la tabla de mareas de la pared", OK),

  // 25 · Procesión del Carmen
  n("esc-25", "figuracion", "Vecinos y veraneantes: rodar en la procesión real del Carmen", "cientos de VECINOS y VERANEANTES", VA),
  n("esc-25", "vehiculos", "Barcos engalanados de la cofradía, por acuerdo", "barcos engalanados con banderas de colores", VA, 500),
  n("esc-25", "vehiculos", "Bote azul recién pintado, con guirnalda", "el bote azul de Rosa, recién pintado", NO, 150),
  n("esc-25", "vehiculos", "Lancha de cámara para seguir al bote", undefined, NO),
  n("esc-25", "sonido", "Banda de música y sirenas en directo, y ambiente aparte", "Una banda de música toca en el puerto", NO),
  n("esc-25", "attrezzo", "Corona de flores blancas, tres iguales", "una corona de flores blancas", NO, 90),
  n("esc-25", "animales", "Faro a proa con pañuelo y chaleco salvavidas de perro", "con un pañuelo atado al cuello", NO, 35),
  n("esc-25", "maquillaje", "Tobillo vendado (Diego)", "con el tobillo vendado", NO),
  n("esc-25", "especialistas", "Chalecos salvavidas para todos los que van en barco", undefined, VA, 120),
];

/** Reparto: el número es el del plan de rodaje (1 = protagonista). */
export interface Interprete {
  numero: number;
  personaje: string;
  nombre: string;
  /** Minutos de maquillaje y vestuario antes de estar listo para rodar. */
  preparacion: number;
  /** Menor de edad: horario limitado y tutor en el set. */
  menor?: boolean;
  /** Solo pone la voz: se graba antes, no se cita en las hojas. */
  soloVoz?: boolean;
}

export const REPARTO: Interprete[] = [
  { numero: 1, personaje: "NOA", nombre: "Lucía Bouzas", preparacion: 45, menor: true },
  { numero: 2, personaje: "ROSA", nombre: "Mercedes Lois", preparacion: 60 },
  { numero: 3, personaje: "DIEGO", nombre: "Iago Ferreiro", preparacion: 30, menor: true },
  { numero: 4, personaje: "TOMÁS", nombre: "Antonio Durán", preparacion: 45 },
  { numero: 5, personaje: "CHUS", nombre: "Teresa Abal", preparacion: 45 },
  { numero: 6, personaje: "CARMEN", nombre: "Sonia Regueira", preparacion: 30 },
  { numero: 7, personaje: "PESCADOR", nombre: "Manolo Otero", preparacion: 20 },
  { numero: 8, personaje: "SUBASTADOR", nombre: "Ramiro Gil", preparacion: 15 },
  { numero: 9, personaje: "LOCUTOR", nombre: "Alberto Seoane", preparacion: 0, soloVoz: true },
];

/**
 * Quién sale en cada escena, hable o no. El lector de Fountain solo ve a quien tiene diálogo, y
 * cuenta como presentes a las voces por teléfono o radio: esto es lo que corrige la IA en el desglose.
 */
export const APARICIONES: Record<string, string[]> = {
  "esc-1": ["NOA"],
  "esc-2": ["NOA", "CHUS"],
  "esc-3": ["ROSA"],
  "esc-4": ["NOA", "ROSA"],
  "esc-5": ["NOA"],
  "esc-6": ["ROSA", "NOA", "DIEGO", "SUBASTADOR"],
  "esc-7": ["NOA", "DIEGO"],
  "esc-8": ["NOA", "DIEGO"],
  "esc-9": ["ROSA", "CHUS", "PESCADOR"],
  "esc-10": ["ROSA", "NOA"],
  "esc-11": ["ROSA", "NOA"],
  "esc-12": ["NOA"],
  "esc-13": ["NOA", "ROSA"],
  "esc-14": ["NOA", "DIEGO"],
  "esc-15": ["NOA", "DIEGO"],
  "esc-16": ["ROSA"],
  "esc-17": ["ROSA", "CHUS", "CARMEN", "PESCADOR"],
  "esc-18": ["NOA", "DIEGO"],
  "esc-19": ["ROSA", "CHUS"],
  "esc-20": ["TOMÁS"],
  "esc-21": ["ROSA", "CHUS"],
  "esc-22": ["ROSA", "CHUS", "NOA", "DIEGO"],
  "esc-23": ["NOA", "ROSA", "TOMÁS", "CHUS", "DIEGO", "CARMEN"],
  "esc-24": ["NOA", "ROSA", "TOMÁS"],
  "esc-25": ["NOA", "ROSA", "TOMÁS", "CHUS", "DIEGO"],
};

export interface MiembroEquipo {
  nombre: string;
  puesto: string;
  area: "Dirección" | "Producción" | "Cámara" | "Sonido" | "Arte" | "Vestuario y maquillaje";
}

export const EQUIPO: MiembroEquipo[] = [
  { nombre: "Juan Paraíso", puesto: "Dirección", area: "Dirección" },
  { nombre: "Marta Gil", puesto: "Ayudante de dirección", area: "Dirección" },
  { nombre: "Teresa Lago", puesto: "Script", area: "Dirección" },
  { nombre: "Sergio Pardo", puesto: "Jefe de producción", area: "Producción" },
  { nombre: "Hugo Serrano", puesto: "Auxiliar de producción", area: "Producción" },
  { nombre: "Xabier Lema", puesto: "Coordinador de seguridad y especialistas", area: "Producción" },
  { nombre: "Lola Méndez", puesto: "Dirección de fotografía", area: "Cámara" },
  { nombre: "Pablo Ortiz", puesto: "Foquista", area: "Cámara" },
  { nombre: "Dani Rubio", puesto: "Eléctrico", area: "Cámara" },
  { nombre: "Iván Rey", puesto: "Sonido directo", area: "Sonido" },
  { nombre: "Paula Soler", puesto: "Dirección de arte", area: "Arte" },
  { nombre: "Nerea Campos", puesto: "Vestuario", area: "Vestuario y maquillaje" },
  { nombre: "Alba Ruiz", puesto: "Maquillaje y peluquería", area: "Vestuario y maquillaje" },
];

export type EstadoPermiso = "concedido" | "solicitado" | "pendiente";

export interface SitioReal {
  /** Nombre del sitio en el guion (place). */
  sitio: string;
  lugar: string;
  zona: string;
  permiso: EstadoPermiso;
  notas: string;
}

export const SITIOS: SitioReal[] = [
  {
    sitio: "AUTOBÚS DE LÍNEA",
    lugar: "Autobús de la empresa comarcal, con su conductor",
    zona: "Carretera de la costa",
    permiso: "solicitado",
    notas: "Se rueda en marcha, con el autobús vacío salvo tres figurantes. Tráfico corta el tramo de curvas dos horas.",
  },
  {
    sitio: "PUERTO DE ARNELA",
    lugar: "Puerto pesquero de la cofradía",
    zona: "Puerto",
    permiso: "concedido",
    notas: "La cofradía lo cede por la tarde, cuando acaba la descarga. Para las noches de lluvia (19 y 23) se avisa a los vecinos y se cierra el paso de coches.",
  },
  {
    sitio: "ROCAS DE PUNTA NEGRA",
    lugar: "Rocas bajas de la punta norte",
    zona: "A 10 minutos a pie del puerto",
    permiso: "solicitado",
    notas: "Solo en bajamar: mirar la tabla de mareas de cada jornada. O Corvo se recrea en una roca baja y segura. Ningún menor en la roca real. Coordinador de seguridad y socorrista en todas las tomas.",
  },
  {
    sitio: "CASA DE ROSA",
    lugar: "Casa de pescadores cedida por una vecina",
    zona: "Barrio alto del puerto",
    permiso: "concedido",
    notas: "Cocina, cuarto y porche en la misma casa: no hay que moverse. La lluvia de la 16 se hace desde fuera, con barra de lluvia.",
  },
  {
    sitio: "LONJA DE ARNELA",
    lugar: "Lonja de la cofradía",
    zona: "Puerto",
    permiso: "concedido",
    notas: "Se rueda al acabar la subasta de verdad, hacia las 9:00, con los compradores reales (firman la cesión de imagen). Suelo mojado: calzado que no resbale.",
  },
  {
    sitio: "FARO DE ARNELA",
    lugar: "Faro de la punta sur",
    zona: "Acantilado, 15 minutos en coche",
    permiso: "pendiente",
    notas: "Lo autoriza la Autoridad Portuaria. Hora mágica: 40 minutos útiles antes de la puesta de sol.",
  },
  {
    sitio: "BAR DE CHUS",
    lugar: "Bar del puerto",
    zona: "Puerto",
    permiso: "concedido",
    notas: "Cierra los lunes. Para la escena de noche se paga el cierre de una tarde.",
  },
  {
    sitio: "SENDERO DE LA COSTA",
    lugar: "Senda costera entre el puerto y la punta norte",
    zona: "Espacio natural protegido",
    permiso: "solicitado",
    notas: "Red Natura: permiso de la Xunta, quince personas de equipo como máximo y ningún vehículo en la senda.",
  },
  {
    sitio: "COCHE DE TOMÁS",
    lugar: "Plató con pantalla LED y coche cedido",
    zona: "Nave de producción, Santiago",
    permiso: "concedido",
    notas: "Lluvia y luces de camiones en la pantalla: más seguro y más barato que rodar de noche en la autovía.",
  },
  {
    sitio: "MAR",
    lugar: "Ría frente al puerto, con lancha de cámara y de seguridad",
    zona: "Bocana del puerto",
    permiso: "solicitado",
    notas: "Permiso de Capitanía Marítima. De noche, solo con la mar por debajo de un metro: las olas grandes se hacen en posproducción. La procesión se rueda en la del Carmen de verdad, el 16 de julio.",
  },
];

/** Datos de cada jornada que pone producción. Las escenas las propone el plan (ADR-002). */
export const JORNADAS = [
  { numero: 1, fecha: "2027-07-12", citacion: "07:00", inicio: "08:00", amanecer: "07:12", atardecer: "22:03", bajamar: "12:40" },
  { numero: 2, fecha: "2027-07-13", citacion: "07:00", inicio: "08:00", amanecer: "07:13", atardecer: "22:02", bajamar: "13:25" },
  { numero: 3, fecha: "2027-07-14", citacion: "07:00", inicio: "08:00", amanecer: "07:14", atardecer: "22:01", bajamar: "14:10" },
  { numero: 4, fecha: "2027-07-16", citacion: "07:00", inicio: "08:00", amanecer: "07:16", atardecer: "21:59", bajamar: "15:45" },
  { numero: 5, fecha: "2027-07-19", citacion: "21:00", inicio: "22:30", amanecer: "07:19", atardecer: "21:57", bajamar: "06:20" },
  { numero: 6, fecha: "2027-07-20", citacion: "21:00", inicio: "22:30", amanecer: "07:20", atardecer: "21:56", bajamar: "07:05" },
  { numero: 7, fecha: "2027-07-21", citacion: "21:00", inicio: "22:30", amanecer: "07:21", atardecer: "21:55", bajamar: "07:50" },
] as const;

/**
 * Orden de rodaje que fija la ayudante de dirección dentro de una jornada, cuando no es el que
 * propone el plan. En la jornada 5 los menores ruedan primero, antes de que avance la noche.
 */
export const ORDEN_AYUDANTE: Record<number, string[]> = {
  5: ["esc-18", "esc-22", "esc-23", "esc-19"],
};

/** Avisos de producción que la IA saca del guion entero, no de una escena. */
export const AVISOS_GUION = [
  "Dos menores (Noa y Diego): autorización de trabajo de menores, tutora en el set y sus escenas de noche al principio de la jornada.",
  "Las escenas en las rocas dependen de la bajamar: el plan tiene que cuadrar con la tabla de mareas.",
  "Un perro, Faro, en siete escenas: adiestradora en todas las jornadas en las que sale.",
];

/** Tipos de plano del storyboard. */
export type TipoPlano = "PG" | "PM" | "PP" | "PD" | "PA" | "CP";

export const TIPOS_PLANO: Record<TipoPlano, string> = {
  PG: "Plano general",
  PA: "Plano americano",
  PM: "Plano medio",
  PP: "Primer plano",
  PD: "Plano detalle",
  CP: "Contraplano",
};

export interface Plano {
  escenaId: string;
  tipo: TipoPlano;
  descripcion: string;
  movimiento?: string;
}

export const STORYBOARD: Plano[] = [
  { escenaId: "esc-1", tipo: "PG", descripcion: "El autobús baja entre pinos y aparece el mar al fondo.", movimiento: "Dron" },
  { escenaId: "esc-1", tipo: "PD", descripcion: "La pantalla del móvil: sin cobertura. Noa borra la respuesta." },
  { escenaId: "esc-2", tipo: "PG", descripcion: "Noa, sola con la maleta, junto a la marquesina. El autobús se va.", movimiento: "Fijo" },
  { escenaId: "esc-2", tipo: "PM", descripcion: "Faro se sienta delante de Noa y la mira." },
  { escenaId: "esc-2", tipo: "CP", descripcion: "Chus, desde la terraza del bar, lanza el llavero." },
  { escenaId: "esc-3", tipo: "PG", descripcion: "Rosa baja por la pared de roca con la cuerda a la cintura.", movimiento: "Teleobjetivo desde la punta" },
  { escenaId: "esc-3", tipo: "PP", descripcion: "Rosa cuenta las olas moviendo los labios." },
  { escenaId: "esc-3", tipo: "PM", descripcion: "La ola la cubre entera. La espuma baja y sigue allí." },
  { escenaId: "esc-4", tipo: "PM", descripcion: "Noa sentada en la maleta; Rosa entra chorreando.", movimiento: "Fijo" },
  { escenaId: "esc-4", tipo: "PD", descripcion: "Los percebes caen en el fregadero como piedras." },
  { escenaId: "esc-5", tipo: "PD", descripcion: "La foto: Tomás niño en el bote azul con Rosa y Manuel." },
  { escenaId: "esc-5", tipo: "PM", descripcion: "Noa, subida a la cama, busca cobertura en la ventana." },
  { escenaId: "esc-6", tipo: "PD", descripcion: "La pantalla de la subasta: el precio baja hasta 65." },
  { escenaId: "esc-6", tipo: "PP", descripcion: "Noa hace la cuenta con los dedos." },
  { escenaId: "esc-7", tipo: "PA", descripcion: "Diego, sentado en el borde del muelle, pescando con sedal." },
  { escenaId: "esc-7", tipo: "PG", descripcion: "O Corvo a lo lejos, con forma de cabeza de pájaro.", movimiento: "Panorámica lenta" },
  { escenaId: "esc-8", tipo: "PG", descripcion: "Noa y Diego en el murete del faro, contra el sol que cae.", movimiento: "Contraluz" },
  { escenaId: "esc-9", tipo: "PM", descripcion: "Rosa y Chus en la barra; los jubilados del tute detrás." },
  { escenaId: "esc-9", tipo: "PP", descripcion: "Rosa deja la taza con un golpe seco." },
  { escenaId: "esc-10", tipo: "PA", descripcion: "Abuela y nieta sentadas frente al mar, contando olas.", movimiento: "Fijo" },
  { escenaId: "esc-10", tipo: "PD", descripcion: "La mano de Noa con el corte, dentro del agua del mar." },
  { escenaId: "esc-10", tipo: "PD", descripcion: "Las manos de Rosa, llenas de cicatrices blancas." },
  { escenaId: "esc-11", tipo: "PD", descripcion: "Rosa dobla un percebe y saca la carne entera." },
  { escenaId: "esc-11", tipo: "PM", descripcion: "Rosa enciende la radio para no contestar." },
  { escenaId: "esc-12", tipo: "PD", descripcion: "El chat: \"llévame a O Corvo\". Los tres puntitos." },
  { escenaId: "esc-13", tipo: "PM", descripcion: "Noa descuelga el neopreno; al fondo, Rosa dormida.", movimiento: "Profundidad de campo" },
  { escenaId: "esc-14", tipo: "PG", descripcion: "Los dos y el perro por la senda, con el cielo cerrándose.", movimiento: "Dron" },
  { escenaId: "esc-15", tipo: "PG", descripcion: "Cruzan saltando de piedra en piedra hacia O Corvo." },
  { escenaId: "esc-15", tipo: "PP", descripcion: "Noa se ríe con la rasqueta en la mano." },
  { escenaId: "esc-15", tipo: "PG", descripcion: "El paso ya es mar. Están atrapados.", movimiento: "Grúa que sube" },
  { escenaId: "esc-16", tipo: "PM", descripcion: "Los clavos vacíos del porche." },
  { escenaId: "esc-16", tipo: "PD", descripcion: "La bajamar rodeada en rojo: 17:10." },
  { escenaId: "esc-17", tipo: "PG", descripcion: "Rosa entra en el bar lleno; todo el mundo se calla." },
  { escenaId: "esc-18", tipo: "PM", descripcion: "Noa y Diego encajados en la grieta, abrazados, bajo la lluvia.", movimiento: "Cámara en mano" },
  { escenaId: "esc-19", tipo: "PM", descripcion: "Rosa tira del cordón del motor. Chus salta dentro." },
  { escenaId: "esc-20", tipo: "PP", descripcion: "Tomás al volante, con la lluvia en el parabrisas." },
  { escenaId: "esc-21", tipo: "PG", descripcion: "El bote, pequeño, entre olas negras.", movimiento: "Desde la lancha de cámara" },
  { escenaId: "esc-21", tipo: "PD", descripcion: "El destello del reflectante en lo alto de la roca." },
  { escenaId: "esc-22", tipo: "PP", descripcion: "Rosa cuenta: cinco, seis... \"¡Ahora!\"" },
  { escenaId: "esc-22", tipo: "PM", descripcion: "Rosa mete los brazos en el agua y saca a Noa." },
  { escenaId: "esc-23", tipo: "PG", descripcion: "El bote entra en el puerto entre luces de emergencia.", movimiento: "Grúa" },
  { escenaId: "esc-23", tipo: "PM", descripcion: "Noa pone la mano de su padre en la de su abuela." },
  { escenaId: "esc-24", tipo: "PD", descripcion: "Noa rodea con el bolígrafo rojo la bajamar del dieciséis." },
  { escenaId: "esc-25", tipo: "PG", descripcion: "La ría llena de barcos engalanados.", movimiento: "Dron" },
  { escenaId: "esc-25", tipo: "PD", descripcion: "La corona de flores se aleja hacia O Corvo." },
  { escenaId: "esc-25", tipo: "PP", descripcion: "Noa cuenta las olas. Rosa sonríe." },
];
