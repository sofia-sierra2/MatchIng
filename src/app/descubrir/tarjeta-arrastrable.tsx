"use client";

import { useImperativeHandle, useRef, type Ref } from "react";
import { animate, motion, useMotionValue, useTransform } from "motion/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Accion, Tarjeta } from "./tipos";
import { VISUAL_TIPO } from "@/components/tipos";
import { IconoCandado, IconoFlecha, TrazoCircuito } from "@/components/iconos";
import { AVISOS } from "@/contenido/avisos";

const EASE_OUT = [0.23, 1, 0.32, 1] as const;
/** Distancia (px) o velocidad (px/s) a partir de la cual el gesto cuenta. */
const UMBRAL = 110;
const VELOCIDAD = 600;

export type Modo = "gesto" | "boton" | "teclado";
export interface ControlTarjeta {
  lanzar: (accion: Accion, modo: Modo) => void;
}

export function TarjetaArrastrable({
  tarjeta,
  alSalir,
  reducido,
  regresaDe,
  ref,
}: {
  tarjeta: Tarjeta;
  alSalir: (accion: Accion) => void;
  reducido: boolean;
  /** Si la tarjeta vuelve por «Deshacer», desde qué lado entra. */
  regresaDe?: Accion;
  ref?: Ref<ControlTarjeta>;
}) {
  const router = useRouter();
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const opacidad = useMotionValue(1);
  const rotacion = useTransform(x, [-240, 0, 240], reducido ? [0, 0, 0] : [-12, 0, 12]);
  const selloSi = useTransform(x, [20, UMBRAL], [0, 1]);
  const selloNo = useTransform(x, [-UMBRAL, -20], [1, 0]);
  const selloGuardar = useTransform(y, [-UMBRAL, -20], [1, 0]);
  const arrastro = useRef(false);
  const saliendo = useRef(false);

  const lanzar = (accion: Accion, modo: Modo) => {
    if (saliendo.current) return;
    saliendo.current = true;
    // Teclado y movimiento reducido: sin vuelo, solo un fundido corto.
    if (modo === "teclado" || reducido) {
      animate(opacidad, 0, { duration: 0.15, ease: "easeOut" }).then(() => alSalir(accion));
      return;
    }
    const ancho = typeof window === "undefined" ? 600 : window.innerWidth;
    const alto = typeof window === "undefined" ? 800 : window.innerHeight;
    const destino =
      accion === "guardar"
        ? animate(y, -alto, { duration: 0.22, ease: EASE_OUT })
        : animate(x, (accion === "interes" ? 1 : -1) * (ancho * 0.9 + 200), { duration: 0.22, ease: EASE_OUT });
    destino.then(() => alSalir(accion));
  };

  useImperativeHandle(ref, () => ({ lanzar }));

  const { color, etiqueta, Icono } = VISUAL_TIPO[tarjeta.tipo];
  const inicial = regresaDe
    ? reducido
      ? { opacity: 0 }
      : regresaDe === "guardar"
        ? { y: -260, opacity: 0 }
        : { x: regresaDe === "interes" ? 320 : -320, opacity: 0 }
    : reducido
      ? { opacity: 0 }
      : { scale: 0.96, y: 10 };

  return (
    <motion.article
      aria-roledescription="tarjeta"
      aria-label={`${etiqueta}: ${tarjeta.titulo}`}
      initial={inicial}
      animate={{ scale: 1, y: 0, x: 0, opacity: 1 }}
      transition={{ duration: 0.22, ease: EASE_OUT }}
      style={{ x, y, rotate: rotacion, opacity: opacidad, touchAction: "none" }}
      drag
      dragMomentum={false}
      onDragStart={() => {
        arrastro.current = true;
      }}
      onDragEnd={(_, info) => {
        const { offset, velocity } = info;
        const horizontal = Math.abs(offset.x) >= Math.abs(offset.y);
        if (horizontal && (offset.x > UMBRAL || (velocity.x > VELOCIDAD && offset.x > 30))) return lanzar("interes", "gesto");
        if (horizontal && (offset.x < -UMBRAL || (velocity.x < -VELOCIDAD && offset.x < -30))) return lanzar("no", "gesto");
        if (!horizontal && (offset.y < -UMBRAL || (velocity.y < -VELOCIDAD && offset.y < -30))) return lanzar("guardar", "gesto");
        // No alcanzó: vuelve a su sitio con un resorte suave e interrumpible.
        const vuelta = reducido ? { duration: 0 } : { type: "spring" as const, bounce: 0.2, duration: 0.4 };
        animate(x, 0, vuelta);
        animate(y, 0, vuelta);
      }}
      onClick={() => {
        if (arrastro.current) {
          arrastro.current = false;
          return;
        }
        router.push(tarjeta.href);
      }}
      className="absolute inset-0 flex cursor-grab touch-none select-none flex-col overflow-hidden rounded-[22px] border border-linea bg-white shadow-[0_1px_2px_rgba(34,29,82,.06),0_16px_36px_-12px_rgba(34,29,82,.28)] active:cursor-grabbing"
    >
      <div className="relative flex h-[92px] shrink-0 flex-col justify-between overflow-hidden px-4 py-3 text-white sm:h-[112px] sm:p-4" style={{ background: color }}>
        <TrazoCircuito className="absolute -right-5 -top-3 opacity-20" />
        <span className="relative inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider">
          <Icono tam={18} /> {etiqueta}
        </span>
        <span className="relative self-start rounded-lg bg-amarillo px-2.5 py-1 font-mono text-[13px] font-semibold text-tinta">
          {tarjeta.puntaje} % afinidad
        </span>
      </div>

      <div className="flex min-h-0 flex-1 flex-col gap-2.5 p-4 sm:gap-3 sm:p-5">
        <div>
          <h2 className="line-clamp-3 text-[20px] font-semibold leading-tight tracking-tight text-tinta">{tarjeta.titulo}</h2>
          <p className="mt-1.5 text-[13px] text-gris">{tarjeta.meta}</p>
          {tarjeta.paraPublicacion && (
            <p className="mt-1 text-[13px] text-tinta">
              Sugerida para <span className="font-medium">{tarjeta.paraPublicacion}</span>
            </p>
          )}
        </div>

        {tarjeta.razones.length > 0 && (
          <div className="rounded-xl bg-morado-50 px-3 py-2.5">
            <p className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-morado-oscuro">Por qué coinciden</p>
            <ul className="space-y-1 text-[13px] text-tinta">
              {tarjeta.razones.slice(0, 3).map((r) => (
                <li key={r} className="flex gap-2">
                  <span aria-hidden="true" className="mt-[5px] size-2 shrink-0 rotate-45 rounded-[2px] border-2 border-morado" />
                  {r}
                </li>
              ))}
            </ul>
          </div>
        )}

        {tarjeta.requisitos.length > 0 && (
          <div>
            <p className="mb-1.5 text-xs text-gris">{tarjeta.tipo === "persona" ? "Habilidades" : "Requisitos clave"}</p>
            <ul className="flex flex-wrap gap-1.5">
              {tarjeta.requisitos.slice(0, 4).map((r) => (
                <li key={r} className="rounded-lg border border-linea px-2 py-0.5 text-xs text-tinta">{r}</li>
              ))}
            </ul>
          </div>
        )}

        <div className="mt-auto flex items-center justify-between gap-2 border-t border-dashed border-linea pt-2.5 text-[11px] text-gris sm:text-xs">
          <span className="flex items-center gap-1.5">
            <IconoCandado tam={14} /> {AVISOS.contactoMutuo}
          </span>
          <Link
            href={tarjeta.href}
            onClick={(e) => e.stopPropagation()}
            className="flex shrink-0 items-center gap-1 font-medium text-morado hover:underline"
          >
            Detalle <IconoFlecha tam={14} />
          </Link>
        </div>
      </div>

      {/* Sellos que aparecen al acercarse al umbral */}
      <motion.span aria-hidden="true" style={{ opacity: selloSi }} className="pointer-events-none absolute left-5 top-12 -rotate-12 rounded-lg border-[3px] border-exito bg-white/90 px-2.5 py-1 text-lg font-extrabold tracking-wide text-exito">
        ME INTERESA
      </motion.span>
      <motion.span aria-hidden="true" style={{ opacity: selloNo }} className="pointer-events-none absolute right-5 top-12 rotate-12 rounded-lg border-[3px] border-peligro bg-white/90 px-2.5 py-1 text-lg font-extrabold tracking-wide text-peligro">
        AHORA NO
      </motion.span>
      <motion.span aria-hidden="true" style={{ opacity: selloGuardar }} className="pointer-events-none absolute inset-x-0 top-12 mx-auto w-max rounded-lg border-[3px] border-morado bg-white/90 px-2.5 py-1 text-lg font-extrabold tracking-wide text-morado">
        GUARDAR
      </motion.span>
    </motion.article>
  );
}
