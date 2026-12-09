/** La pizarra de la claqueta que encabeza cada proyecto: franjas, título y casillas (ADR-013). */
export function PizarraProyecto({
  titulo,
  estado,
  casillas,
}: {
  titulo: string;
  estado: string;
  casillas: { nombre: string; valor: string }[];
}) {
  return (
    <div className="aparecer border border-border bg-[var(--superficie)]">
      <div aria-hidden className="franjas h-3 border-b border-border" />
      <div className="grid sm:grid-cols-[minmax(0,1fr)_auto]">
        <div className="flex flex-col gap-1 px-4 py-3 sm:border-r sm:border-border">
          <span className="etiqueta">Prod.</span>
          <h1 className="titular aberracion glitch text-[2.2rem] leading-[0.95] md:text-[2.8rem]">{titulo}</h1>
        </div>
        <div className="flex items-center gap-2 border-t border-border px-4 py-3 sm:border-t-0">
          <span aria-hidden className="size-2 animate-pulse bg-[var(--rec)] motion-reduce:animate-none" />
          <span className="etiqueta">{estado}</span>
        </div>
      </div>
      <dl className="grid grid-cols-1 border-t border-border sm:grid-cols-3">
        {casillas.map((c, i) => (
          <div
            key={c.nombre}
            className={`flex flex-col gap-0.5 px-4 py-2.5 ${i > 0 ? "border-t border-border sm:border-l sm:border-t-0" : ""}`}
          >
            <dt className="etiqueta">{c.nombre}</dt>
            <dd className="text-[14px] font-medium">{c.valor}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
