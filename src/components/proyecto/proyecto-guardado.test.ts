import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { StoredNeed } from "@/application/necesidades";
import { planOf, warningScenesOf } from "@/application/plan";
import type { StoredProject } from "@/application/proyectos";
import { suggestNeeds } from "@/domain/suggested-needs";
import { consultasDe, fechasDeRodaje } from "./datos-ejemplo";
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

describe("espacioDeProyecto con necesidades guardadas", () => {
  const base = { origin: "explicita", accepted: true, status: "pendiente" } as const;
  const guardadas: StoredNeed[] = [
    { ...base, id: "n1", sceneId: "e1", category: "attrezzo", description: "Espejo de camerino", sourceQuote: "se mira en el espejo" },
    { ...base, id: "n2", sceneId: "e2", category: "iluminacion", description: "Marquesina con luces", status: "conseguida" },
    { ...base, id: "n3", sceneId: "e2", category: "equipo", description: "Grúa pequeña", origin: "sugerida" },
    { ...base, id: "n4", sceneId: "e1", category: "vestuario", description: "Bata", origin: "sugerida", accepted: false },
  ];
  const espacio = espacioDeProyecto(guardado, guardadas);

  it("las pasa a la forma de las pantallas, con su identificador para poder marcarlas", () => {
    expect(espacio.necesidades).toEqual([
      { id: "n1", escenaId: "e1", departamento: "attrezzo", texto: "Espejo de camerino", origen: "guion", cita: "se mira en el espejo", estado: "pendiente" },
      { id: "n2", escenaId: "e2", departamento: "efectos", texto: "Marquesina con luces", origen: "guion", estado: "conseguido" },
      { id: "n3", escenaId: "e2", departamento: "equipo", texto: "Grúa pequeña", origen: "regla", estado: "pendiente" },
    ]);
  });

  it("deja fuera las sugerencias que el organizador ha descartado", () => {
    expect(espacio.necesidades.map((n) => n.id)).not.toContain("n4");
  });

  it("el desglose las enseña con su progreso, las vistas y, con acciones, para añadir y quitar", () => {
    const acciones = { anadir: async () => ({}), marcar: async () => true, borrar: async () => true };
    const html = renderToString(createElement(TableroDesglose, { proyecto: espacio, acciones }));
    expect(html).toMatch(/1(<!-- -->)? de (<!-- -->)?3(<!-- -->)? necesidades conseguidas/);
    expect(html).toContain("Espejo de camerino");
    expect(html).toContain("Por localización");
    expect(html).toContain("Por jornada");
    expect(html).toContain("Añadir necesidad");
    expect(html).toContain("Quitar Grúa pequeña");
    expect(html).not.toContain("Deshacer mis marcas");
    expect(html).toContain("Sugerida");
  });

  it("enseña en su escena las sugerencias pendientes, con su motivo y para aceptarlas o descartarlas", () => {
    const acciones = { anadir: async () => ({}), marcar: async () => true, borrar: async () => true, decidir: async () => true };
    const sugerencias = suggestNeeds(guardado.scenes);
    expect(sugerencias.map((s) => `${s.sceneId}:${s.rule}`)).toEqual(["e2:exterior-noche"]);
    const html = renderToString(createElement(TableroDesglose, { proyecto: espacio, acciones, sugerencias }));
    expect(html).toContain("Sugerencias para esta escena");
    expect(html).toContain("Focos y grupo electrógeno");
    expect(html).toContain("Exterior de noche: hay que iluminar y llevar corriente.");
    expect(html).toContain("Añadir Focos y grupo electrógeno");
    expect(html).toContain("Descartar Focos y grupo electrógeno");
  });

  it("con la acción de la IA ofrece leer el guion, y las necesidades guardadas enseñan su frase (RF-03)", () => {
    const acciones = { anadir: async () => ({}), marcar: async () => true, borrar: async () => true, extraerIA: async () => ({}) };
    const conCita = espacioDeProyecto(guardado, [
      { id: "n9", sceneId: "e1", category: "attrezzo", description: "Espejo", origin: "explicita", accepted: true, status: "pendiente", sourceQuote: "Clara se mira al espejo." },
    ]);
    const html = renderToString(createElement(TableroDesglose, { proyecto: conCita, acciones }));
    expect(html).toContain("Leer el guion con IA");
    expect(html).toContain("Del guion: &quot;Clara se mira al espejo.&quot;");
  });

  it("sin acciones (un ejemplo) no deja añadir ni quitar y guarda las marcas en el navegador", () => {
    const html = renderToString(createElement(TableroDesglose, { proyecto: espacio }));
    expect(html).not.toContain("Añadir necesidad");
    expect(html).not.toContain("Leer el guion con IA");
    expect(html).not.toContain("Quitar");
    expect(html).toContain("Deshacer mis marcas");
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

  it("con plan guardado, las jornadas son las del organizador (RF-08)", () => {
    const conPlan = espacioDeProyecto(guardado, [], [{ sceneIds: ["e2"] }, { sceneIds: ["e1"] }]);
    expect(conPlan.analisis.schedule.map((d) => d.sceneIds)).toEqual([["e2"], ["e1"]]);
    expect(consultasDe(conPlan).jornadaDe("e1")).toBe(2);
  });

  it("el plan guardable pide fecha y horas, avisa con el dominio y ofrece guardarlo (RF-09, RF-10)", () => {
    const plan = planOf(guardado, [{ light: "NOCHE", sceneIds: ["e1", "e2"], date: "2027-03-01", callTime: "18:00" }]);
    const html = renderToString(
      createElement(TableroPlan, {
        proyecto: espacioDeProyecto(guardado, [], plan.days),
        guardable: {
          inicial: plan.days,
          propuesta: plan.proposal,
          guardado: plan.saved,
          escenas: warningScenesOf(guardado),
          sinDireccion: ["CALLE DEL TEATRO"],
          descansoMinimo: 12,
          guardar: async () => ({ ok: true as const }),
        },
      }),
    );
    expect(html).toContain('type="date"');
    expect(html).toContain('value="2027-03-01"');
    expect(html).toContain('value="18:00"');
    expect(html).toContain("Guardar plan");
    expect(html).toContain("CALLE DEL TEATRO no tiene dirección");
  });

  it("sin plan guardado avisa de que es la propuesta y de las jornadas sin fecha", () => {
    const plan = planOf(guardado, []);
    const html = renderToString(
      createElement(TableroPlan, {
        proyecto: espacio,
        guardable: {
          inicial: plan.days,
          propuesta: plan.proposal,
          guardado: false,
          escenas: warningScenesOf(guardado),
          sinDireccion: [],
          descansoMinimo: 12,
          guardar: async () => ({ ok: true as const }),
        },
      }),
    );
    expect(html).toContain("todavía no se ha guardado");
    expect(html).toContain("Jornada sin fecha");
  });
});

describe("fechas de rodaje de la cabecera", () => {
  it("van de la primera a la última aunque las jornadas estén desordenadas", () => {
    expect(fechasDeRodaje(["2027-07-21", "2027-07-12"])).toBe("Del 12 de julio al 21 de julio de 2027");
  });

  it("una sola fecha no se enseña como intervalo", () => {
    expect(fechasDeRodaje(["2027-03-15", "2027-03-15"])).toBe("El 15 de marzo de 2027");
  });

  it("si cambia el año, lo dice en las dos", () => {
    expect(fechasDeRodaje(["2027-12-30", "2028-01-02"])).toBe("Del 30 de diciembre de 2027 al 2 de enero de 2028");
  });

  it("sin fechas no hay texto", () => {
    expect(fechasDeRodaje([])).toBeUndefined();
  });
});
