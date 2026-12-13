/** Lo que ha pasado al leer el guion con IA, en una frase para el organizador (RF-03). */
export function resumenIA({ added, duplicates, rejected }: { added: number; duplicates: number; rejected: number }): string {
  const partes = [
    added === 0
      ? "La IA no ha encontrado necesidades nuevas"
      : added === 1
        ? "Se ha añadido 1 necesidad con la frase del guion de la que sale"
        : `Se han añadido ${added} necesidades con la frase del guion de la que salen`,
  ];
  if (duplicates) partes.push(duplicates === 1 ? "1 ya estaba" : `${duplicates} ya estaban`);
  if (rejected) {
    partes.push(
      rejected === 1
        ? "se ha descartado 1 propuesta que no citaba una frase real del guion"
        : `se han descartado ${rejected} propuestas que no citaban una frase real del guion`,
    );
  }
  return `${partes.join(", ")}.`;
}
