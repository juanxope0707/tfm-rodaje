import { describe, expect, it } from "vitest";
import { isHeadingLine, normalizeKeyword, parseHeading, suggestPlace } from "./heading";

describe("isHeadingLine", () => {
  it.each([
    "INT. CASA DE ANA - DÍA",
    "EXT. CALLE - NOCHE",
    "INT./EXT. COCHE - DÍA",
    "INT/EXT COCHE - DÍA",
    "EXT./INT. PORTAL - NOCHE",
    "I/E COCHE - DÍA",
    "INTERIOR CASA - DÍA",
    "EXTERIOR PLAYA - DÍA",
    "EST. CIUDAD - AMANECER",
    "int. cocina - día",
  ])("reconoce %s", (line) => {
    expect(isHeadingLine(line)).toBe(true);
  });

  it.each(["Interiormente lo sabe.", "INTRO", "Exterminio total", "ANA"])("no confunde %s", (line) => {
    expect(isHeadingLine(line)).toBe(false);
  });
});

describe("parseHeading", () => {
  it("separa interior, localización y luz", () => {
    expect(parseHeading("INT. CASA DE ANA - COCINA - NOCHE")).toEqual({
      intExt: "INT",
      setName: "CASA DE ANA - COCINA",
      timeOfDay: "NOCHE",
    });
  });

  it("lee exterior y día con tilde", () => {
    expect(parseHeading("EXT. PARQUE - DÍA")).toEqual({
      intExt: "EXT",
      setName: "PARQUE",
      timeOfDay: "DIA",
    });
  });

  it.each([
    ["INT./EXT. COCHE - DÍA", "INT/EXT"],
    ["EXT/INT PORTAL - DÍA", "INT/EXT"],
    ["I/E COCHE - DÍA", "INT/EXT"],
    ["INTERIOR BAR - DÍA", "INT"],
    ["EXTERIOR BAR - DÍA", "EXT"],
    ["EST. CIUDAD - DÍA", "EXT"],
  ])("%s es %s", (heading, intExt) => {
    expect(parseHeading(heading).intExt).toBe(intExt);
  });

  it.each(["AMANECER", "ATARDECER", "MAÑANA", "TARDE", "DAY", "DUSK"])("%s cuenta como día", (word) => {
    expect(parseHeading(`EXT. PLAYA - ${word}`).timeOfDay).toBe("DIA");
  });

  it("NIGHT cuenta como noche", () => {
    expect(parseHeading("EXT. BEACH - NIGHT").timeOfDay).toBe("NOCHE");
  });

  it.each(["CONTINUO", "CONTINUACIÓN", "MÁS TARDE", "MOMENTOS DESPUÉS", "CONTINUOUS"])(
    "%s hereda la luz de la escena anterior",
    (word) => {
      expect(parseHeading(`INT. PASILLO - ${word}`, "NOCHE")).toEqual({
        intExt: "INT",
        setName: "PASILLO",
        timeOfDay: "NOCHE",
      });
    },
  );

  it("deja la luz sin definir si el encabezado no la dice", () => {
    expect(parseHeading("INT. SÓTANO")).toEqual({
      intExt: "INT",
      setName: "SÓTANO",
      timeOfDay: "SIN_DEFINIR",
    });
  });

  it("no toma como luz un último tramo que no lo es", () => {
    expect(parseHeading("INT. CASA DE ANA - COCINA").setName).toBe("CASA DE ANA - COCINA");
  });

  it("normaliza espacios y mayúsculas de la localización", () => {
    expect(parseHeading("int.   casa  de ana – salón — día").setName).toBe("CASA DE ANA - SALÓN");
  });

  it("acepta un encabezado forzado sin prefijo", () => {
    expect(parseHeading("FLASHBACK - NOCHE")).toEqual({
      intExt: "INT",
      setName: "FLASHBACK",
      timeOfDay: "NOCHE",
    });
  });

  it("pone un nombre por defecto si no hay localización", () => {
    expect(parseHeading("INT. ").setName).toBe("SIN LOCALIZACIÓN");
  });
});

describe("suggestPlace", () => {
  it("propone el sitio real a partir del primer tramo", () => {
    expect(suggestPlace("CASA DE ANA - COCINA")).toBe("CASA DE ANA");
    expect(suggestPlace("PARQUE")).toBe("PARQUE");
  });
});

describe("normalizeKeyword", () => {
  it("quita tildes y pasa a mayúsculas", () => {
    expect(normalizeKeyword(" Mañana ")).toBe("MANANA");
  });
});
