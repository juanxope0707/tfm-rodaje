import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { PublicSheet } from "@/application/hojas";
import { HojaPersonal } from "./hoja-personal";
import { PanelHojas, type PanelHojasProps } from "./proyecto/panel-hojas";

const hoja: PublicSheet = {
  projectTitle: "Marea de prueba",
  person: { id: "p1", name: "Pedro Gil", role: "Actor", character: "PEDRO" },
  expiresAt: "2027-03-10T23:59:59.000Z",
  days: [
    {
      number: 2,
      date: "2027-03-03",
      callTime: "09:30",
      scenes: [
        {
          id: "s2",
          order: 2,
          heading: "EXT. PLAYA - DÍA",
          setName: "PLAYA",
          eighths: 12,
          characters: ["PEDRO"],
          location: { name: "Playa de Somo", address: "Somo, Cantabria", latitude: 43.45, longitude: -3.73 },
        },
      ],
      locations: [{ name: "Playa de Somo", address: "Somo, Cantabria", latitude: 43.45, longitude: -3.73 }],
      bring: [{ id: "n2", sceneId: "s2", category: "attrezzo", description: "Toalla de rayas", status: "pendiente" }],
      forScenes: [{ id: "n1", sceneId: "s2", category: "vestuario", description: "Neopreno negro", status: "pendiente" }],
    },
  ],
};

describe("HojaPersonal", () => {
  it("enseña la citación, el sitio con mapa, sus escenas y lo que le toca traer", () => {
    const html = renderToString(createElement(HojaPersonal, { hoja }));
    expect(html).toContain("Marea de prueba");
    expect(html).toContain("Pedro Gil");
    expect(html).toContain("09:30");
    expect(html).toContain("miércoles, 3 de marzo");
    expect(html).toContain("Somo, Cantabria");
    expect(html).toContain("openstreetmap.org");
    expect(html).toContain("EXT. PLAYA - DÍA");
    expect(html).toContain("Toalla de rayas");
    expect(html).toContain("Neopreno negro");
    expect(html).toContain("10 de marzo");
  });

  it("explica cuando la persona no sale en ninguna jornada", () => {
    const html = renderToString(createElement(HojaPersonal, { hoja: { ...hoja, days: [] } }));
    expect(html).toContain("PEDRO no sale en ninguna jornada");
  });
});

const ok = async () => ({ ok: true as const });
const props: PanelHojasProps = {
  equipo: [
    { id: "m1", name: "Ana Ruiz", role: "Actriz", character: "ANA" },
    { id: "m2", name: "Luis Gil", role: "Sonido" },
  ],
  personajes: ["ANA", "PEDRO"],
  enlaces: [{ id: "l1", crewMemberId: "m1", expiresAt: "2027-03-10T23:59:59.000Z", state: "activo" }],
  necesidades: [{ id: "n1", escena: 2, departamento: "Attrezzo", texto: "Toalla", responsable: "m2" }],
  conFechas: true,
  hojaPublicaDisponible: true,
  acciones: {
    anadir: async () => ({ ok: true, id: "x" }),
    quitar: ok,
    asignar: ok,
    crearEnlace: async () => ({ ok: true, token: "t", expiresAt: "" }),
    revocar: ok,
  },
};

describe("PanelHojas", () => {
  it("lista el equipo con el estado de su enlace y solo ofrece personajes sin intérprete", () => {
    const html = renderToString(createElement(PanelHojas, props));
    expect(html).toContain("Ana Ruiz");
    expect(html).toContain("Enlace activo hasta el 10 de marzo");
    expect(html).toContain("Sin enlace");
    expect(html).toContain("Revocar");
    expect(html).toContain('<option value="PEDRO">PEDRO</option>');
    expect(html).not.toContain('<option value="ANA">ANA</option>');
    expect(html).toContain("Quién trae qué");
    expect(html).toMatch(/<option value="m2" selected="">Luis Gil<\/option>/);
  });

  it("avisa si faltan fechas o la clave del servidor, y no deja crear enlaces sin fechas", () => {
    const html = renderToString(createElement(PanelHojas, { ...props, conFechas: false, hojaPublicaDisponible: false }));
    expect(html).toContain("pon fecha a las jornadas");
    expect(html).toContain("SUPABASE_SECRET_KEY");
    for (const texto of ["Nuevo enlace", "Crear enlace"]) {
      const boton = html.slice(0, html.indexOf(texto)).split("<button").at(-1)!;
      expect(boton).toContain('disabled=""');
    }
  });

  it("explica los vacíos: sin equipo y sin necesidades", () => {
    const html = renderToString(createElement(PanelHojas, { ...props, equipo: [], enlaces: [], necesidades: [] }));
    expect(html).toContain("Todavía no hay nadie");
    expect(html).toContain("No hay necesidades guardadas");
  });
});
