/** Esqueleto mientras se lee el proyecto con la sesión del usuario. */
export function Cargando() {
  return (
    <div aria-hidden className="flex flex-col gap-4">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        {Array.from({ length: 5 }, (_, i) => (
          <div key={i} className="superficie h-20 animate-pulse opacity-60" />
        ))}
      </div>
      <div className="superficie h-80 animate-pulse opacity-60" />
    </div>
  );
}
