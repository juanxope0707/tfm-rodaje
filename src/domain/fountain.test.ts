import { describe, expect, it } from "vitest";
import { normalizeCharacterName, parseFountain } from "./fountain";

const CORTO = `Título: La taza
Autor: Guion de prueba
Fecha: 05/12/2026

FUNDIDO DESDE NEGRO:

INT. CASA DE ANA - COCINA - NOCHE #1#

Ana coge la taza de café. Está fría.
Mira el reloj de la pared.

ANA
(en voz baja)
Otra vez tarde.

LUIS (O.S.)
¿Sigues despierta?

CORTE A:

EXT. CALLE - NOCHE

Un Seat 600 rojo aparca frente al portal.

[[Nota: confirmar el coche con producción]]

INT. CASA DE ANA - SALÓN - CONTINUO

LUIS
Te he traído churros.

ANA (CONT.)
Son las tres de la mañana.

/* Escena descartada
INT. BAR - DÍA
*/

EXT. PARQUE - DÍA

Niños jugando.
`;

describe("parseFountain", () => {
  const script = parseFountain(CORTO);

  it("lee la portada", () => {
    expect(script.titlePage).toEqual({
      título: "La taza",
      autor: "Guion de prueba",
      fecha: "05/12/2026",
    });
  });

  it("encuentra las escenas en orden e ignora el bloque descartado", () => {
    expect(script.scenes.map((s) => s.heading)).toEqual([
      "INT. CASA DE ANA - COCINA - NOCHE",
      "EXT. CALLE - NOCHE",
      "INT. CASA DE ANA - SALÓN - CONTINUO",
      "EXT. PARQUE - DÍA",
    ]);
    expect(script.scenes.map((s) => s.order)).toEqual([1, 2, 3, 4]);
  });

  it("guarda el número de escena forzado", () => {
    expect(script.scenes[0].number).toBe("1");
    expect(script.scenes[1].number).toBeUndefined();
  });

  it("resuelve CONTINUO con la luz de la escena anterior", () => {
    expect(script.scenes.map((s) => s.timeOfDay)).toEqual(["NOCHE", "NOCHE", "NOCHE", "DIA"]);
  });

  it("separa acción, personaje, acotación y diálogo", () => {
    expect(script.scenes[0].elements).toEqual([
      { kind: "action", text: "Ana coge la taza de café. Está fría.\nMira el reloj de la pared." },
      { kind: "character", text: "ANA" },
      { kind: "parenthetical", text: "(en voz baja)" },
      { kind: "dialogue", text: "Otra vez tarde." },
      { kind: "character", text: "LUIS" },
      { kind: "dialogue", text: "¿Sigues despierta?" },
      { kind: "transition", text: "CORTE A:" },
    ]);
  });

  it("lista los personajes con diálogo sin extensiones ni repeticiones", () => {
    expect(script.scenes[0].speakingCharacters).toEqual(["ANA", "LUIS"]);
    expect(script.scenes[2].speakingCharacters).toEqual(["LUIS", "ANA"]);
  });

  it("quita las notas del texto", () => {
    expect(JSON.stringify(script.scenes[1])).not.toContain("confirmar el coche");
  });

  it("ignora lo que va antes de la primera escena", () => {
    expect(script.scenes[0].elements[0].kind).toBe("action");
  });
});

describe("parseFountain: casos límite", () => {
  it("devuelve un guion vacío si no hay texto", () => {
    expect(parseFountain("")).toEqual({ titlePage: {}, scenes: [] });
  });

  it("no toma como portada una primera línea que no es una clave conocida", () => {
    const script = parseFountain("Ojo: esto es acción\n\nINT. BAR - DÍA\n\nNada.\n");
    expect(script.titlePage).toEqual({});
    expect(script.scenes).toHaveLength(1);
  });

  it("une los valores de portada con sangría", () => {
    const script = parseFountain("Title: La taza\nAuthor:\n    Ana\n    Luis\n\nINT. BAR - DÍA\n");
    expect(script.titlePage).toEqual({ title: "La taza", author: "Ana\nLuis" });
  });

  it("acepta saltos de línea de Windows y BOM", () => {
    const script = parseFountain("﻿INT. BAR - DÍA\r\n\r\nNada.\r\n");
    expect(script.scenes[0].setName).toBe("BAR");
    expect(script.scenes[0].elements).toEqual([{ kind: "action", text: "Nada." }]);
  });

  it("lee encabezados forzados con punto", () => {
    const script = parseFountain(".FLASHBACK - NOCHE\n\nRecuerdos.\n");
    expect(script.scenes[0]).toMatchObject({ heading: "FLASHBACK - NOCHE", timeOfDay: "NOCHE" });
  });

  it("no toma como encabezado una línea que empieza por dos puntos", () => {
    const script = parseFountain("INT. BAR - DÍA\n\n...y se va.\n");
    expect(script.scenes).toHaveLength(1);
    expect(script.scenes[0].elements[0]).toEqual({ kind: "action", text: "...y se va." });
  });

  it("no toma como encabezado un INT. pegado a otro párrafo", () => {
    const script = parseFountain("INT. BAR - DÍA\n\nEntra.\nINT. sigue siendo acción\n");
    expect(script.scenes).toHaveLength(1);
  });

  it("lee personajes forzados con @, acción forzada con ! y diálogo doble con ^", () => {
    const script = parseFountain(
      "INT. BAR - DÍA\n\n@McQueen\nHola.\n\n!SILENCIO TOTAL.\nNadie habla.\n\nANA ^\nAdiós.\n",
    );
    expect(script.scenes[0].elements).toEqual([
      { kind: "character", text: "MCQUEEN" },
      { kind: "dialogue", text: "Hola." },
      { kind: "action", text: "SILENCIO TOTAL.\nNadie habla." },
      { kind: "character", text: "ANA" },
      { kind: "dialogue", text: "Adiós." },
    ]);
  });

  it("lee transiciones forzadas con > y centrados como acción", () => {
    const script = parseFountain("INT. BAR - DÍA\n\n> FUNDIDO A NEGRO.\n\n> FIN <\n");
    expect(script.scenes[0].elements).toEqual([
      { kind: "transition", text: "FUNDIDO A NEGRO." },
      { kind: "action", text: "FIN" },
    ]);
  });

  it("ignora secciones, sinopsis y saltos de página", () => {
    const script = parseFountain("# Acto 1\n\n= Ana espera\n\nINT. BAR - DÍA\n\n===\n\nNada.\n");
    expect(script.scenes[0].elements).toEqual([{ kind: "action", text: "Nada." }]);
  });

  it("no confunde con un personaje una línea en mayúsculas seguida de línea en blanco", () => {
    const script = parseFountain("INT. BAR - DÍA\n\nSILENCIO.\n\nNada.\n");
    expect(script.scenes[0].speakingCharacters).toEqual([]);
  });

  it("ignora un diálogo que va antes de la primera escena", () => {
    const script = parseFountain("ANA\nHola.\n\nINT. BAR - DÍA\n\nNada.\n");
    expect(script.scenes).toHaveLength(1);
    expect(script.scenes[0].speakingCharacters).toEqual([]);
  });

  it("escucha el diálogo hasta el final del fichero", () => {
    const script = parseFountain("INT. BAR - DÍA\n\nANA\nHola.");
    expect(script.scenes[0].elements).toEqual([
      { kind: "character", text: "ANA" },
      { kind: "dialogue", text: "Hola." },
    ]);
  });
});

describe("parseFountain: textos preparados para atascarlo", () => {
  const N = 100_000;
  const bar = "INT. BAR - DÍA\n\n";

  it.each([
    ["notas sin cerrar", bar + "[[".repeat(N / 2)],
    ["bloques sin cerrar", bar + "/*".repeat(N / 2)],
    ["espacios en el encabezado", `INT. BAR${" ".repeat(N)}X\n\nNada.`],
    ["espacios en el personaje", `${bar}ANA${" ".repeat(N)}X\nHola.`],
    ["paréntesis sin cerrar en el personaje", `${bar}ANA ${"(".repeat(N)}\nHola.`],
  ])("lee deprisa %s", (_, source) => {
    const start = performance.now();
    expect(parseFountain(source).scenes).toHaveLength(1);
    // Tarda milésimas; con las expresiones regulares de antes eran varios segundos
    expect(performance.now() - start).toBeLessThan(1000);
  });

  it("quita las marcas de una línea centrada, también si va forzada con !", () => {
    const script = parseFountain(`${bar}> FIN <\n\n!>FIN<`);
    expect(script.scenes[0].elements.map((e) => e.text)).toEqual(["FIN", "FIN"]);
  });

  it("deja como texto una nota o un bloque sin cerrar", () => {
    const script = parseFountain(`${bar}Uno [[fuera]] dos [[ tres. /* cuatro`);
    expect(script.scenes[0].elements).toEqual([{ kind: "action", text: "Uno  dos [[ tres. /* cuatro" }]);
  });

  it("solo toma como número lo que va entre dos # al final y sin espacios", () => {
    const heading = (line: string) => {
      const [scene] = parseFountain(`${line}\n\nNada.`).scenes;
      return [scene.heading, scene.number];
    };
    expect(heading("INT. BAR #12A#")).toEqual(["INT. BAR", "12A"]);
    expect(heading("INT. BAR #1 2#")).toEqual(["INT. BAR #1 2#", undefined]);
    expect(heading("INT. BAR ##")).toEqual(["INT. BAR ##", undefined]);
    expect(heading("INT. BAR #")).toEqual(["INT. BAR #", undefined]);
    expect(heading("INT. BAR #3")).toEqual(["INT. BAR #3", undefined]);
  });
});

describe("normalizeCharacterName", () => {
  it.each([
    ["ANA)", "ANA)"],
    ["ANA (V.O.) X)", "ANA (V.O.) X)"],
    ["ANA ((OFF)", "ANA"],
    ["ANA (V.O.)", "ANA"],
    ["LUIS (O.S.) (CONT'D)", "LUIS"],
    ["@de la Fuente", "DE LA FUENTE"],
    ["MARÍA ^", "MARÍA"],
    ["  DON   PEPE  ", "DON PEPE"],
  ])("%s se queda en %s", (cue, name) => {
    expect(normalizeCharacterName(cue)).toBe(name);
  });
});
