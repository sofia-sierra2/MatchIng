import type { Franja } from "./match";

/** Un bloque de horario de una oportunidad: día (1 = lunes) y horas "HH:MM". */
export interface Bloque {
  dia: number;
  inicio: string;
  fin: string;
}

export const NOMBRE_DIA = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"];

/** Límites de las franjas del perfil, en minutos: mañana 6-12, tarde 12-18, noche 18-24. */
const FRANJAS_MIN: ["manana" | "tarde" | "noche", number, number][] = [
  ["manana", 6 * 60, 12 * 60],
  ["tarde", 12 * 60, 18 * 60],
  ["noche", 18 * 60, 24 * 60],
];

const minutos = (hhmm: string) => {
  const m = /^([01]\d|2[0-3]):([0-5]\d)(?::\d\d)?$/.exec(hhmm);
  return m ? Number(m[1]) * 60 + Number(m[2]) : NaN;
};

/** Franjas (para el match) que toca cada bloque, sin repetir. */
export function franjasDeBloques(bloques: Bloque[]): Franja[] {
  const salida = new Set<Franja>();
  for (const b of bloques) {
    const ini = minutos(b.inicio);
    const fin = minutos(b.fin);
    for (const [franja, desde, hasta] of FRANJAS_MIN) {
      if (ini < hasta && fin > desde) salida.add(`${b.dia}-${franja}` as Franja);
    }
  }
  return [...salida];
}

/** Lee los bloques del formulario (campos paralelos) y devuelve los válidos o un error. */
export function leerBloques(dias: string[], inicios: string[], fines: string[]): { bloques: Bloque[] } | { error: string } {
  const bloques: Bloque[] = [];
  for (let i = 0; i < dias.length; i++) {
    const dia = Number(dias[i]);
    const inicio = (inicios[i] ?? "").slice(0, 5);
    const fin = (fines[i] ?? "").slice(0, 5);
    if (!dias[i] && !inicio && !fin) continue;
    if (!(dia >= 1 && dia <= 7) || Number.isNaN(minutos(inicio)) || Number.isNaN(minutos(fin))) {
      return { error: "Cada horario necesita día, hora de inicio y hora de fin." };
    }
    if (minutos(inicio) >= minutos(fin)) return { error: `El horario del ${NOMBRE_DIA[dia - 1].toLowerCase()} termina antes de empezar.` };
    bloques.push({ dia, inicio, fin });
  }
  if (bloques.length === 0) return { error: "Agrega al menos un horario con día y horas." };
  if (bloques.length > 14) return { error: "Máximo 14 horarios." };
  return { bloques: bloques.sort((a, b) => a.dia - b.dia || minutos(a.inicio) - minutos(b.inicio)) };
}

/** «Lun 14:00–16:00» */
export const formatearBloque = (b: Bloque) => `${NOMBRE_DIA[b.dia - 1].slice(0, 3)} ${b.inicio.slice(0, 5)}–${b.fin.slice(0, 5)}`;
