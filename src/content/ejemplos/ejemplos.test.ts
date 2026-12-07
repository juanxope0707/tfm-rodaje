import { describe, expect, it } from "vitest";
import { breakdownScript } from "@/application/analizar-guion";
import { EJEMPLOS, ejemploPorSlug, rutaEjemplo } from ".";

/**
 * Los datos de producción de los ejemplos se escriben a mano (ADR-011). Estas comprobaciones
 * evitan que se desajusten de su guion: si se cambia una escena, el test dice qué dato ha quedado colgado.
 */
describe("proyectos de ejemplo", () => {
  it("hay dos, cada uno con su slug", () => {
    expect(EJEMPLOS.map((e) => e.slug)).toEqual(["marea-baja", "el-ultimo-tranvia"]);
    expect(ejemploPorSlug("el-ultimo-tranvia")?.analisis.title).toBe("El último tranvía");
    expect(ejemploPorSlug("no-existe")).toBeUndefined();
    expect(rutaEjemplo("marea-baja")).toBe("/proyectos/ejemplo/marea-baja");
  });

  describe.each(EJEMPLOS.map((e) => [e.slug, e] as const))("%s", (_, ejemplo) => {
    const { analisis } = ejemplo;
    const escenas = new Set(analisis.scenes.map((e) => e.id));
    const acciones = new Map(
      breakdownScript(ejemplo.guion).scenes.map((s) => [
        s.id,
        s.elements.filter((el) => el.kind === "action").map((el) => el.text).join("\n"),
      ]),
    );
    const personajes = new Set(ejemplo.reparto.map((r) => r.personaje));

    it("cada necesidad es de una escena que existe y su cita está en el texto de esa escena", () => {
      for (const n of ejemplo.necesidades) {
        expect(escenas, n.texto).toContain(n.escenaId);
        if (n.cita) expect(acciones.get(n.escenaId), n.texto).toContain(n.cita);
        expect(n.origen).toBe(n.cita ? "guion" : "ia");
      }
    });

    it("no hay dos necesidades iguales en la misma escena (la clave del navegador es escena y texto)", () => {
      const claves = ejemplo.necesidades.map((n) => `${n.escenaId}|${n.texto}`);
      expect(new Set(claves).size).toBe(claves.length);
    });

    it("las apariciones cubren todas las escenas y solo con personajes del reparto", () => {
      expect(Object.keys(ejemplo.apariciones).sort()).toEqual([...escenas].sort());
      for (const quien of Object.values(ejemplo.apariciones).flat()) expect(personajes).toContain(quien);
    });

    it("hay datos de producción para cada jornada del plan", () => {
      expect(ejemplo.jornadas.map((j) => j.numero)).toEqual(analisis.schedule.map((d) => d.number));
      const fechas = ejemplo.jornadas.map((j) => j.fecha);
      expect([...fechas].sort()).toEqual(fechas);
    });

    it("el orden de la ayudante solo reordena las escenas de su jornada", () => {
      for (const [numero, ids] of Object.entries(ejemplo.ordenAyudante)) {
        const dia = analisis.schedule.find((d) => d.number === Number(numero));
        expect([...ids].sort()).toEqual([...(dia?.sceneIds ?? [])].sort());
      }
    });

    it("cada localización del guion tiene su sitio real, y no sobra ninguno", () => {
      expect(ejemplo.sitios.map((s) => s.sitio).sort()).toEqual(analisis.places.map((p) => p.location).sort());
    });

    it("el storyboard tiene planos de escenas que existen", () => {
      expect(ejemplo.storyboard.length).toBeGreaterThan(0);
      for (const p of ejemplo.storyboard) expect(escenas).toContain(p.escenaId);
    });

    it("las líneas del presupuesto que vienen del desglose apuntan a una necesidad que existe", () => {
      const claves = new Set(ejemplo.necesidades.map((n) => `${n.escenaId}|${n.texto}`));
      const lineas = ejemplo.presupuesto.capitulos.flatMap((c) => c.lineas);
      expect(new Set(lineas.map((l) => l.id)).size).toBe(lineas.length);
      for (const l of lineas) if (l.necesidad) expect(claves).toContain(l.necesidad);
    });
  });
});
