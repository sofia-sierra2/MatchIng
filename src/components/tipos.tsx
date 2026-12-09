import type { ComponentType } from "react";
import { IconoBirrete, IconoEdificio, IconoEngranaje, IconoMatraz, IconoNodos, IconoOrbita, IconoPersona } from "./iconos";
import type { Tipo } from "@/lib/datos";

export type TipoTarjeta = Tipo | "persona";

export const VISUAL_TIPO: Record<TipoTarjeta, { etiqueta: string; plural: string; color: string; Icono: ComponentType<{ tam?: number }> }> = {
  semillero: { etiqueta: "Semillero", plural: "Semilleros", color: "var(--tipo-semillero)", Icono: IconoMatraz },
  proyecto: { etiqueta: "Proyecto", plural: "Proyectos", color: "var(--tipo-proyecto)", Icono: IconoEngranaje },
  equipo: { etiqueta: "Equipo", plural: "Equipos", color: "var(--tipo-equipo)", Icono: IconoNodos },
  empresa: { etiqueta: "Empresa aliada", plural: "Empresas", color: "var(--tipo-empresa)", Icono: IconoEdificio },
  egresado: { etiqueta: "Egresados", plural: "Egresados", color: "var(--tipo-egresado)", Icono: IconoBirrete },
  intercambio: { etiqueta: "Intercambio", plural: "Intercambios", color: "var(--tipo-intercambio)", Icono: IconoOrbita },
  persona: { etiqueta: "Persona para tu equipo", plural: "Personas", color: "var(--tipo-persona)", Icono: IconoPersona },
};

/** Distintivo de tipo: color + icono + nombre (el color nunca va solo). */
export function DistintivoTipo({ tipo, claro = false }: { tipo: TipoTarjeta; claro?: boolean }) {
  const { etiqueta, color, Icono } = VISUAL_TIPO[tipo];
  return (
    <span
      className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider"
      style={{ color: claro ? "#fff" : color }}
    >
      <Icono tam={16} />
      {etiqueta}
    </span>
  );
}
