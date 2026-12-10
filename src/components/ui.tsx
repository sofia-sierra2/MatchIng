import Link from "next/link";
import type { ReactNode } from "react";
import { MODALIDADES, formatearFecha, type Oportunidad } from "@/lib/datos";
import { PESOS, PUNTAJE_MINIMO, type ResultadoMatch } from "@/lib/match";
import { DistintivoTipo, VISUAL_TIPO } from "./tipos";
import { IconoCircuitoRoto, IconoEngranaje } from "./iconos";
import { AVISOS } from "@/contenido/avisos";

export const estiloCampo =
  "w-full rounded-xl border border-linea bg-white px-3.5 py-2.5 text-[15px] text-tinta placeholder:text-gris/70 transition-[border-color,box-shadow] duration-150 focus:border-morado focus:outline-none focus:ring-4 focus:ring-morado/15";
export const estiloBoton =
  "presionable inline-flex items-center justify-center gap-2 rounded-xl bg-morado px-4 py-2.5 text-sm font-semibold text-white transition-colors duration-150 hover:bg-morado-oscuro disabled:opacity-50";
export const estiloBotonSecundario =
  "presionable inline-flex items-center justify-center gap-2 rounded-xl border border-linea bg-white px-3.5 py-2 text-sm font-medium text-tinta transition-colors duration-150 hover:border-morado hover:text-morado";
export const estiloBotonAmarillo =
  "presionable inline-flex items-center justify-center gap-2 rounded-xl bg-amarillo px-4 py-2.5 text-sm font-semibold text-tinta transition-colors duration-150 hover:bg-[#e6ad00]";

export function Chips({ items, tono = "gris" }: { items: string[]; tono?: "gris" | "azul" }) {
  items = [...new Set(items)];
  if (items.length === 0) return null;
  const color = tono === "azul" ? "bg-azul-50 text-azul-oscuro" : "border border-linea bg-white text-tinta";
  return (
    <ul className="flex flex-wrap gap-1.5">
      {items.map((x) => (
        <li key={x} className={`rounded-lg px-2.5 py-1 text-xs ${color}`}>{x}</li>
      ))}
    </ul>
  );
}

/** Afinidad en amarillo con texto tinta (8,9:1). */
export function Puntaje({ valor }: { valor: number }) {
  return (
    <span className="inline-flex shrink-0 items-center whitespace-nowrap rounded-lg bg-amarillo px-2 py-0.5 font-mono text-xs font-semibold text-tinta">
      {valor} % afinidad
    </span>
  );
}

export function Razones({ resultado, titulo = false }: { resultado: ResultadoMatch; titulo?: boolean }) {
  if (resultado.razones.length === 0) return null;
  return (
    <div className={titulo ? "rounded-xl bg-morado-50 px-3 py-2.5" : ""}>
      {titulo && <p className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-morado-oscuro">Por qué coinciden</p>}
      <ul className="space-y-1 text-[13px] text-tinta">
        {resultado.razones.map((r) => (
          <li key={r} className="flex gap-2">
            <span aria-hidden="true" className="mt-[5px] size-2 shrink-0 rotate-45 rounded-[2px] border-2 border-morado" />
            {r}
          </li>
        ))}
      </ul>
    </div>
  );
}

const COMPONENTES_AFINIDAD = [
  { clave: "intereses", nombre: "Intereses en común" },
  { clave: "habilidades", nombre: "Habilidades pedidas" },
  { clave: "disponibilidad", nombre: "Horario compatible" },
  { clave: "contexto", nombre: "Programa y semestre" },
] as const;

/** Cómo se calculó la afinidad: cada componente con su peso (ver src/lib/match.ts y docs/roles-y-permisos.md). */
export function DesgloseAfinidad({ resultado }: { resultado: ResultadoMatch }) {
  return (
    <details className="group rounded-xl border border-linea px-3 py-2.5 text-[13px]">
      <summary className="cursor-pointer list-none font-medium text-tinta">
        ¿Cómo se calcula? <span className="text-gris group-open:hidden">Ver detalle</span>
      </summary>
      <ul className="mt-3 space-y-2.5">
        {COMPONENTES_AFINIDAD.map(({ clave, nombre }) => {
          const valor = resultado.desglose[clave];
          const peso = PESOS[clave];
          return (
            <li key={clave}>
              <div className="flex justify-between gap-2">
                <span>{nombre} <span className="text-gris">· pesa {Math.round(peso * 100)} %</span></span>
                <span className="font-mono">+{Math.round(valor * peso * 100)}</span>
              </div>
              <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-morado-50">
                <div className="h-full rounded-full bg-morado" style={{ width: `${Math.round(valor * 100)}%` }} />
              </div>
            </li>
          );
        })}
      </ul>
      <p className="mt-3 text-xs text-gris">
        La suma da tu afinidad ({resultado.puntaje} %). Sugerimos lo que pasa de {PUNTAJE_MINIMO} %. Si la convocatoria no pide habilidades u horario, ese componente cuenta completo.
      </p>
    </details>
  );
}

export function TarjetaOportunidad({ op, resultado }: { op: Oportunidad; resultado?: ResultadoMatch }) {
  const { color } = VISUAL_TIPO[op.tipo];
  return (
    <Link
      href={`/oportunidades/${op.id}`}
      className="presionable group relative flex flex-col gap-2.5 overflow-hidden rounded-2xl border border-linea bg-white p-4 pl-5 shadow-[0_1px_2px_rgba(34,29,82,.05)] transition-[border-color,box-shadow] duration-200 [@media(hover:hover)]:hover:border-morado/40 [@media(hover:hover)]:hover:shadow-[0_8px_24px_-10px_rgba(34,29,82,.25)]"
    >
      <span aria-hidden="true" className="absolute inset-y-0 left-0 w-1.5" style={{ background: color }} />
      <div className="flex items-center justify-between gap-2">
        <DistintivoTipo tipo={op.tipo} />
        {resultado ? (
          <Puntaje valor={resultado.puntaje} />
        ) : (
          op.estado === "cerrada" && <span className="rounded-md bg-linea px-2 py-0.5 text-xs text-gris">Cerrada</span>
        )}
      </div>
      <h3 className="font-semibold leading-snug text-tinta">{op.titulo}</h3>
      <p className="text-xs text-gris">
        {MODALIDADES[op.modalidad]} · Cierra {formatearFecha(op.fechaCierre)}
        {op.cupos ? ` · ${op.cupos} cupos` : ""}
      </p>
      <Chips items={[...op.intereses, ...op.habilidades]} />
      {resultado && <Razones resultado={resultado} />}
    </Link>
  );
}

export function Seccion({ titulo, children, accion, id }: { titulo: string; children: ReactNode; accion?: ReactNode; id?: string }) {
  return (
    <section id={id} className="rounded-2xl border border-linea bg-white p-5 shadow-[0_1px_2px_rgba(34,29,82,.05)]">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="text-base font-semibold text-tinta">{titulo}</h2>
        {accion}
      </div>
      {children}
    </section>
  );
}

export function EncabezadoPagina({ titulo, descripcion, accion }: { titulo: string; descripcion?: string; accion?: ReactNode }) {
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-tinta">{titulo}</h1>
        {descripcion && <p className="mt-1 text-sm text-gris">{descripcion}</p>}
      </div>
      {accion}
    </header>
  );
}

export function MarcaBorrador() {
  if (!AVISOS.borrador) return null;
  return (
    <span className="inline-block rounded-md border border-amarillo bg-amarillo-50 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-tinta">
      {AVISOS.marcaBorrador}
    </span>
  );
}

export function EstadoVacio({ titulo, texto, accion }: { titulo: string; texto?: string; accion?: ReactNode }) {
  return (
    <div className="fondo-plano aparecer flex flex-col items-center justify-center gap-3 rounded-2xl border border-linea px-6 py-12 text-center">
      <span className="grid size-14 place-items-center rounded-2xl bg-white text-morado shadow-sm"><IconoEngranaje tam={30} /></span>
      <p className="font-semibold text-tinta">{titulo}</p>
      {texto && <p className="max-w-sm text-sm text-gris">{texto}</p>}
      {accion}
    </div>
  );
}

export function EstadoError({ titulo, texto, accion }: { titulo: string; texto?: string; accion?: ReactNode }) {
  return (
    <div role="alert" className="aparecer flex flex-col items-center justify-center gap-3 rounded-2xl border border-[#f3c7c2] bg-[#fef6f5] px-6 py-12 text-center">
      <span className="text-peligro"><IconoCircuitoRoto tam={36} /></span>
      <p className="font-semibold text-tinta">{titulo}</p>
      {texto && <p className="max-w-sm text-sm text-gris">{texto}</p>}
      {accion}
    </div>
  );
}
