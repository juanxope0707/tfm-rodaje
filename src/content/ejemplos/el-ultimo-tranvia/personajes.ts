import type { Personaje } from "@/application/storyboard";

/** Cómo es cada personaje de "El último tranvía", sacado de cómo los presenta el guion. */
export const PERSONAJES_VISUALES: Record<string, Personaje> = {
  ELENA: {
    nombre: "ELENA",
    descripcion: "conductora de tranvía de 62 años, delgada, pelo gris recogido, uniforme azul de conductora y gorra",
  },
  RAMÓN: {
    nombre: "RAMÓN",
    descripcion: "jefe de cocheras de 65 años, corpulento, bigote canoso, chaleco reflectante sobre un jersey de lana",
  },
  LUCÍA: {
    nombre: "LUCÍA",
    descripcion: "chica de 24 años, pelo rizado corto, abrigo largo y una funda de violonchelo a la espalda",
  },
};
