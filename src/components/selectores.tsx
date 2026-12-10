import { DIAS, FRANJAS } from "@/lib/datos";

export function SelectorEtiquetas({
  nombre,
  etiquetas,
  seleccionadas = [],
}: {
  nombre: string;
  etiquetas: { id: number; nombre: string }[];
  seleccionadas?: string[];
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {etiquetas.map((e) => (
        <label key={e.id} className="cursor-pointer">
          <input type="checkbox" name={nombre} value={e.id} defaultChecked={seleccionadas.includes(e.nombre)} className="peer sr-only" />
          <span className="inline-block presionable rounded-lg border border-linea bg-white px-3 py-1.5 text-[13px] text-tinta transition-colors duration-150 peer-checked:border-morado peer-checked:bg-morado peer-checked:text-white peer-focus-visible:outline peer-focus-visible:outline-3 peer-focus-visible:outline-amarillo">
            {e.nombre}
          </span>
        </label>
      ))}
    </div>
  );
}

export function SelectorFranjas({ nombre, seleccionadas = [] }: { nombre: string; seleccionadas?: string[] }) {
  return (
    <table className="text-xs">
      <thead>
        <tr>
          <th />
          {DIAS.map((d) => <th key={d} className="px-1 pb-1 font-medium text-gris">{d}</th>)}
        </tr>
      </thead>
      <tbody>
        {Object.entries(FRANJAS).map(([franja, etiqueta]) => (
          <tr key={franja}>
            <td className="pr-2 text-gris">{etiqueta}</td>
            {DIAS.map((d, i) => {
              const valor = `${i + 1}-${franja}`;
              return (
                <td key={d} className="p-0.5">
                  <label className="cursor-pointer">
                    <input type="checkbox" name={nombre} value={valor} defaultChecked={seleccionadas.includes(valor)} aria-label={`${d} ${etiqueta}`} className="peer sr-only" />
                    <span className="block h-9 w-10 rounded-lg border border-linea bg-white transition-colors duration-150 peer-checked:border-morado peer-checked:bg-morado peer-focus-visible:outline peer-focus-visible:outline-3 peer-focus-visible:outline-amarillo" />
                  </label>
                </td>
              );
            })}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
