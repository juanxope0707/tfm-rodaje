import type { Personaje } from "@/application/storyboard";

/**
 * Cómo es cada personaje de "Marea baja", sacado de cómo los presenta el guion. Con esto se dibuja
 * una ficha por personaje, que luego va de referencia en cada viñeta donde sale.
 */
export const PERSONAJES_VISUALES: Record<string, Personaje> = {
  NOA: {
    nombre: "NOA",
    descripcion: "chica de 15 años, de ciudad, delgada, pelo castaño largo recogido de cualquier manera, cascos grandes al cuello y sudadera con capucha",
  },
  ROSA: {
    nombre: "ROSA",
    descripcion: "percebeira gallega de 68 años, fuerte y fibrosa, pelo blanco muy corto, cara curtida por el sol y el salitre, manos llenas de cicatrices",
  },
  DIEGO: {
    nombre: "DIEGO",
    descripcion: "chico de 16 años del pueblo, moreno, pelo corto rizado, camiseta de un equipo de fútbol y botas de agua",
  },
  TOMÁS: {
    nombre: "TOMÁS",
    descripcion: "hombre de 46 años, padre de Noa, delgado, barba de pocos días, entradas, camisa y chaqueta de ciudad",
  },
  CHUS: {
    nombre: "CHUS",
    descripcion: "mujer de 63 años, dueña del bar, robusta, pelo gris recogido en un moño, delantal y un trapo al hombro",
  },
  CARMEN: {
    nombre: "CARMEN",
    descripcion: "mujer de 45 años, madre de Diego, pelo negro corto, chubasquero amarillo",
  },
  FARO: {
    nombre: "FARO",
    descripcion: "perro de aguas español negro, mediano, pelo rizado apelmazado de sal",
  },
};
