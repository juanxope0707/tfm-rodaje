import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { StoredProject } from "@/application/proyectos";
import { consultas, consultasDe } from "./datos-ejemplo";
import { ListaLocalizaciones, type LugarGuardado } from "./lista-localizaciones";
import { espacioDeProyecto } from "./proyecto-guardado";

const escena = (id: string, order: number, setName: string, placeName: string, intExt: "INT" | "EXT") => ({
  id,
  order,
  heading: `${intExt}. ${setName} - DÍA`,
  intExt,
  timeOfDay: "DIA" as const,
  eighths: 8,
  setName,
  placeName,
  elements: [{ kind: "action" as const, text: "Pasa algo." }],
});

const guardado: StoredProject = {
  id: "3f0c2a52-7d1e-4b8a-9c2e-1a2b3c4d5e6f",
  title: "La última función",
  eighthsPerDay: 40,
  maxLocationsPerDay: 2,
  scenes: [escena("e1", 1, "TEATRO - CAMERINO", "TEATRO", "INT"), escena("e2", 2, "CALLE DEL TEATRO", "CALLE DEL TEATRO", "EXT")],
};

const acciones = { guardar: async () => ({}), mover: async () => true };

function pintar(lugares: LugarGuardado[]) {
  return renderToString(
    createElement(ListaLocalizaciones, {
      consultas: consultasDe(espacioDeProyecto(guardado)),
      editables: { lugares, acciones },
    }),
  );
}

const teatro: LugarGuardado = {
  id: "p1",
  nombre: "TEATRO",
  viaPublica: false,
  decorados: [{ id: "s1", nombre: "TEATRO - CAMERINO" }],
};
const calle: LugarGuardado = {
  id: "p2",
  nombre: "CALLE DEL TEATRO",
  viaPublica: false,
  decorados: [{ id: "s2", nombre: "CALLE DEL TEATRO" }],
};

describe("ListaLocalizaciones de un proyecto guardado (RF-05, RF-09)", () => {
  it("ofrece poner el sitio real y elegir dónde se rueda cada decorado", () => {
    const html = pintar([teatro, calle]);
    expect(html).toContain("Poner el sitio real y su dirección");
    expect(html).toContain("Rodar en CALLE DEL TEATRO");
    expect(html).toContain("Un sitio propio");
  });

  it("pide revisar un exterior que parece de la vía pública", () => {
    expect(pintar([teatro, calle])).toContain("Parece un exterior en la vía pública");
  });

  it("avisa del permiso si está marcado como vía pública, y no en interiores", () => {
    const html = pintar([{ ...teatro, viaPublica: true }, { ...calle, viaPublica: true }]);
    expect(html.match(/puede necesitar permiso de rodaje del ayuntamiento/g)).toHaveLength(1);
  });

  it("enseña la dirección con su mapa de OpenStreetMap", () => {
    const html = pintar([
      { ...teatro, direccion: "Calle Mayor 3, Madrid", punto: { latitude: 40.4168, longitude: -3.7038 } },
      calle,
    ]);
    expect(html).toContain("Calle Mayor 3, Madrid");
    expect(html).toContain("https://www.openstreetmap.org/export/embed.html");
    expect(html).toContain("Abrir en OpenStreetMap");
    expect(html).toContain("Cambiar el sitio real");
  });
});

describe("ListaLocalizaciones de un ejemplo", () => {
  it("no deja editar ni enseña los avisos calculados: trae sus sitios escritos", () => {
    const html = renderToString(createElement(ListaLocalizaciones, { consultas: consultas("el-ultimo-tranvia") }));
    expect(html).not.toContain("Poner el sitio real");
    expect(html).not.toContain("Parece un exterior");
    expect(html).toMatch(/Permiso (concedido|solicitado|sin pedir)/);
  });
});
