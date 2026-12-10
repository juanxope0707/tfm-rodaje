/**
 * Escribe un PDF mínimo con texto en Courier 12, como lo exportaría un programa de guion. Sirve para
 * probar el lector con ficheros de verdad sin guardar PDF binarios en el repositorio.
 * Cada página es una lista de líneas [x, y, texto]; una página sin líneas simula una hoja escaneada.
 */
export type LineaPdf = [x: number, y: number, texto: string];

function escapar(texto: string): string {
  return texto.replace(/[\\()]/g, (c) => `\\${c}`);
}

export function crearPdf(paginas: LineaPdf[][]): Uint8Array {
  const objetos: string[] = [];
  const fuente = 3;
  const primeraPagina = 4;
  const kids = paginas.map((_, i) => `${primeraPagina + i * 2} 0 R`).join(" ");

  objetos.push("<< /Type /Catalog /Pages 2 0 R >>");
  objetos.push(`<< /Type /Pages /Kids [${kids}] /Count ${paginas.length} >>`);
  objetos.push("<< /Type /Font /Subtype /Type1 /BaseFont /Courier /Encoding /WinAnsiEncoding >>");
  paginas.forEach((lineas, i) => {
    const contenido = lineas.map(([x, y, t]) => `BT /F1 12 Tf ${x} ${y} Td (${escapar(t)}) Tj ET`).join("\n");
    objetos.push(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 ${fuente} 0 R >> >> /Contents ${primeraPagina + i * 2 + 1} 0 R >>`,
    );
    objetos.push(`<< /Length ${contenido.length} >>\nstream\n${contenido}\nendstream`);
  });

  // WinAnsi: una letra, un byte (latin1), así que las posiciones del índice salen de la longitud
  let pdf = "%PDF-1.4\n";
  const posiciones = objetos.map((objeto, i) => {
    const posicion = pdf.length;
    pdf += `${i + 1} 0 obj\n${objeto}\nendobj\n`;
    return posicion;
  });
  const xref = pdf.length;
  pdf += `xref\n0 ${objetos.length + 1}\n0000000000 65535 f \n`;
  pdf += posiciones.map((p) => `${String(p).padStart(10, "0")} 00000 n \n`).join("");
  pdf += `trailer\n<< /Size ${objetos.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;

  return Uint8Array.from(pdf, (c) => c.charCodeAt(0));
}
