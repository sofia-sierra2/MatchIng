export default function Cargando() {
  return (
    <div aria-busy="true" aria-label="Cargando oportunidades">
      <div className="esqueleto mb-2 h-8 w-36" />
      <div className="esqueleto mb-6 h-4 w-72" />
      <div className="esqueleto mb-6 h-32 w-full rounded-2xl" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 6 }, (_, i) => <div key={i} className="esqueleto h-44 rounded-2xl" />)}
      </div>
    </div>
  );
}
