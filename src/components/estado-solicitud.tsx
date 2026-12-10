export const ESTADOS = { pendiente: "Pendiente", aceptada: "Aceptada", rechazada: "Rechazada", cancelada: "Cancelada" } as const;
const COLOR_ESTADO = {
  pendiente: "bg-amarillo-50 text-tinta border-amarillo",
  aceptada: "bg-[#e7f5ee] text-exito border-exito/40",
  rechazada: "bg-[#fef6f5] text-peligro border-peligro/30",
  cancelada: "bg-white text-gris border-linea",
} as const;

export type EstadoSol = keyof typeof ESTADOS;

export function EstadoSolicitud({ estado }: { estado: EstadoSol }) {
  return <span className={`rounded-md border px-2 py-0.5 text-xs font-medium ${COLOR_ESTADO[estado]}`}>{ESTADOS[estado]}</span>;
}

