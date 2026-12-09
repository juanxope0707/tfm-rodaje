import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { StoredProject } from "@/application/proyectos";
import { consultasDe } from "./datos-ejemplo";
import { espacioDeProyecto } from "./proyecto-guardado";
import { TableroDesglose } from "./tablero-desglose";
import { TableroPlan } from "./tablero-plan";

const guardado: StoredProject = {
  id: "3f0c2a52-7d1e-4b8a-9c2e-1a2b3c4d5e6f",
  title: "La última función",
  author: "Marta Ruiz",
  eighthsPerDay: 40,
  maxLocationsPerDay: 2,
  scenes: [
    {
      id: "e1",
      order: 1,
      heading: "INT. TEATRO - CAMERINO - NOCHE",
      intExt: "INT",
      timeOfDay: "NOCHE",
      eighths: 6,
      setName: "TEATRO - CAMERINO",
      placeName: "TEATRO",
      elements: [
        { kind: "action", text: "Clara se mira en el espejo." },
        { kind: "character", text: "CLARA" },
        { kind: "dialogue", text: "Última vez." },
      ],
    },
    {
      id: "e2",
      order: 2,
      heading: "EXT. CALLE DEL TEATRO - NOCHE",
      intExt: "EXT",
      timeOfDay: "NOCHE",
      eighths: 3,
      setName: "CALLE DEL TEATRO",
      elements: [{ kind: "action", text: "La marquesina se apaga." }],
    },
  ],
};

describe("espacioDeProyecto (proyectos guardados en el espacio de trabajo)", () => {
  const espacio = espacioDeProyecto(guardado);

  it("calcula el desglose y el plan con las mismas funciones que los ejemplos", () => {
    expect(espacio.slug).toBe(guardado.id);
    expect(espacio.analisis.title).toBe("La última función");
    expect(espacio.analisis.author).toBe("Marta Ruiz");
    expect(espacio.analisis.scenes.map((s) => s.id)).toEqual(["e1", "e2"]);
    expect(espacio.analisis.places.map((p) => p.location).sort()).toEqual(["CALLE DEL TEATRO", "TEATRO"]);
    expect(espacio.analisis.schedule.length).toBeGreaterThan(0);
  });

  it("deja vacío lo que todavía no está guardado, sin inventarlo", () => {
    expect(espacio.necesidades).toEqual([]);
    expect(espacio.reparto).toEqual([]);
    expect(espacio.equipo).toEqual([]);
    expect(espacio.sitios).toEqual([]);
    expect(espacio.jornadas).toEqual([]);
    expect(espacio.avisosGuion).toEqual([]);
    expect(espacio.storyboard).toEqual([]);
    expect(espacio.vinetas).toEqual({ proveedor: null, vinetas: {} });
    expect(espacio.presupuesto).toEqual({ capitulos: [], imprevistos: 0 });
  });

  it("sirve para las mismas consultas que usan las pantallas de los ejemplos", () => {
    const c = consultasDe(espacio);
    expect(c.repartoDe("e1")).toEqual(["CLARA"]);
    expect(c.repartoDe("e2")).toEqual([]);
    expect(c.numeroReparto("CLARA")).toBeUndefined();
    expect(c.necesidadesDe("e1")).toEqual([]);
    expect(c.jornadaDe("e1")).toBe(1);
    expect(c.sitioReal("TEATRO")).toBeUndefined();
    // Sin fecha ni hora de inicio no hay horario que calcular
    expect(c.horarioDe(1)).toEqual([]);
  });
});

describe("pantallas compartidas con un proyecto guardado", () => {
  const espacio = espacioDeProyecto(guardado);

  it("el desglose explica que aún no hay necesidades y enseña las escenas", () => {
    const html = renderToString(createElement(TableroDesglose, { proyecto: espacio }));
    expect(html).toContain("Todavía no hay necesidades");
    expect(html).not.toContain("necesidades conseguidas");
    expect(html).toContain("INT. TEATRO - CAMERINO - NOCHE");
    expect(html).toContain("CLARA");
  });

  it("el plan reparte las escenas en jornadas sin fecha", () => {
    const html = renderToString(createElement(TableroPlan, { proyecto: espacio }));
    expect(html).toContain("Jornada 1");
    expect(html).toContain("Sin fecha");
    expect(html).toContain("CALLE DEL TEATRO");
  });
});
