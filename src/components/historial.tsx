import { formatearMomento, textoEventoSolicitud, type EventoSolicitud } from "@/lib/historial";

/** Línea de tiempo de una postulación: quién la envió, aceptó, rechazó o canceló, y cuándo. */
export function LineaTiempo({ eventos }: { eventos: EventoSolicitud[] }) {
  if (eventos.length === 0) return null;
  return (
    <details className="group mt-2 text-xs">
      <summary className="cursor-pointer list-none font-medium text-gris hover:text-tinta">
        <span className="group-open:hidden">Ver historial ({eventos.length})</span>
        <span className="hidden group-open:inline">Ocultar historial</span>
      </summary>
      <ol className="mt-2 space-y-1.5 border-l border-linea pl-3">
        {eventos.map((e) => (
          <li key={e.id} className="relative">
            <span aria-hidden="true" className="absolute -left-[16.5px] top-1 size-2 rounded-full bg-morado" />
            <span className="text-tinta">{textoEventoSolicitud(e)}</span> <span className="text-gris">· {formatearMomento(e.fecha)}</span>
          </li>
        ))}
      </ol>
    </details>
  );
}
