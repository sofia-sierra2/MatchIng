import { EsqueletoTarjeta } from "../descubrir/pila";

export default function Cargando() {
  return (
    <div className="mx-auto max-w-md">
      <div className="esqueleto mb-2 h-8 w-40" />
      <div className="esqueleto mb-5 h-4 w-56" />
      <div className="mb-4 flex gap-2">{[0, 1, 2, 3].map((i) => <div key={i} className="esqueleto h-8 w-24 rounded-full" />)}</div>
      <div className="relative h-[min(540px,calc(100dvh-400px))] min-h-[380px]"><EsqueletoTarjeta /></div>
    </div>
  );
}
