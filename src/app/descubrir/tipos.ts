import type { TipoTarjeta } from "@/components/tipos";

export interface Tarjeta {
  clave: string;
  tipo: TipoTarjeta;
  oportunidadId: string;
  titulo: string;
  meta: string;
  razones: string[];
  requisitos: string[];
  puntaje: number;
  href: string;
  /** Solo en tarjetas de oportunidad: la postulación exige hoja de vida. */
  pideHojaVida?: boolean;
  /** Solo en tarjetas de persona: para qué publicación tuya se sugiere. */
  paraPublicacion?: string;
}

export type Accion = "interes" | "no" | "guardar";
