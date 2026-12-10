"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type ComponentType } from "react";
import {
  IconoBrujula,
  IconoBuzon,
  IconoEscudo,
  IconoHistorial,
  IconoLista,
  IconoMas,
  IconoNodos,
  IconoPersona,
  IconoSalir,
  IconoTablero,
} from "./iconos";
import type { ClaveIcono, Enlace, Rol } from "@/lib/roles";

const ICONOS: Record<ClaveIcono, ComponentType<{ tam?: number }>> = {
  brujula: IconoBrujula,
  lista: IconoLista,
  mas: IconoMas,
  nodos: IconoNodos,
  persona: IconoPersona,
  tablero: IconoTablero,
  escudo: IconoEscudo,
  buzon: IconoBuzon,
  historial: IconoHistorial,
};

/** El enlace activo es el más específico que coincide con la ruta. */
function hrefActivo(ruta: string, enlaces: Enlace[]) {
  const candidatos = enlaces.map((e) => e.href).filter((href) => {
    if (href === "/") return ruta === "/";
    if (href === "/explorar") return ruta.startsWith("/explorar") || (ruta.startsWith("/oportunidades/") && !ruta.endsWith("/nueva"));
    return ruta === href || ruta.startsWith(href + "/");
  });
  return candidatos.sort((a, b) => b.length - a.length)[0];
}

/** Logo: «Match» en morado (o blanco sobre fondo oscuro) y «Ing» en amarillo. */
export function Logo({ sobreOscuro = false }: { sobreOscuro?: boolean }) {
  return (
    <span className="text-xl font-bold tracking-tight">
      <span className={sobreOscuro ? "text-white" : "text-morado"}>Match</span>
      <span className="ml-0.5 rounded-md bg-amarillo px-1 text-tinta">Ing</span>
    </span>
  );
}

/** Etiqueta de rol sobre la barra lateral oscura. */
const COLOR_ROL: Record<Rol, string> = {
  admin: "bg-white text-noche",
  publicador: "bg-amarillo text-tinta",
  estudiante: "bg-morado-oscuro text-morado-100",
};

/** La misma etiqueta sobre la barra blanca del celular. */
const COLOR_ROL_CLARO: Record<Rol, string> = {
  admin: "bg-noche text-white",
  publicador: "bg-amarillo text-tinta",
  estudiante: "bg-morado-50 text-morado-oscuro",
};

type Props = {
  salir: () => Promise<void>;
  enlaces: Enlace[];
  rol: Rol;
  nombreRol: string;
  detalleRol: string;
};

/** Contenido del menú: el mismo en la barra lateral de escritorio y en el panel del celular. */
function Menu({ salir, enlaces, rol, nombreRol, detalleRol, alNavegar }: Props & { alNavegar?: () => void }) {
  const activo = hrefActivo(usePathname(), enlaces);
  return (
    <>
      <Link href={rol === "admin" ? "/admin" : "/"} onClick={alNavegar} className="mb-4 px-3"><Logo sobreOscuro /></Link>
      <div className="mb-6 px-3">
        <span className={`inline-block rounded-md px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide ${COLOR_ROL[rol]}`}>{nombreRol}</span>
        {detalleRol !== nombreRol && <p className="mt-1 truncate text-xs text-morado-100" title={detalleRol}>{detalleRol}</p>}
      </div>
      <nav aria-label="Principal" className="flex flex-1 flex-col gap-1 overflow-y-auto">
        {enlaces.map(({ href, largo, icono, destacado }) => {
          const es = activo === href;
          const Icono = ICONOS[icono];
          return (
            <Link
              key={href}
              href={href}
              onClick={alNavegar}
              aria-current={es ? "page" : undefined}
              className={`presionable flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors duration-150 ${
                es ? "bg-morado text-white" : destacado ? "text-white hover:bg-white/10" : "text-morado-100 hover:bg-white/10 hover:text-white"
              }`}
            >
              <span className={destacado ? "grid size-7 place-items-center rounded-lg bg-amarillo text-tinta" : ""}>
                <Icono tam={destacado ? 16 : 20} />
              </span>
              {largo}
            </Link>
          );
        })}
      </nav>
      <form action={salir}>
        <button className="presionable flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-morado-100 hover:bg-white/10 hover:text-white">
          <IconoSalir /> Salir
        </button>
      </form>
    </>
  );
}

/**
 * Escritorio (≥ 1024 px): barra lateral fija.
 * Celular: una barra superior delgada con el botón de menú (tres rayitas) a la izquierda,
 * que abre el mismo menú como panel lateral. Así la pantalla queda libre para el contenido.
 */
export function Navegacion(props: Props) {
  const [abierto, setAbierto] = useState(false);
  const ruta = usePathname();
  const boton = useRef<HTMLButtonElement>(null);

  // Al cambiar de página se cierra el panel.
  useEffect(() => setAbierto(false), [ruta]);

  // Con el panel abierto: Escape lo cierra y la página de fondo no se desplaza.
  useEffect(() => {
    if (!abierto) return;
    const alTeclear = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setAbierto(false);
        boton.current?.focus();
      }
    };
    document.addEventListener("keydown", alTeclear);
    const antes = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", alTeclear);
      document.body.style.overflow = antes;
    };
  }, [abierto]);

  return (
    <>
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col bg-noche px-4 py-6 lg:flex">
        <Menu {...props} />
      </aside>

      <header className="sticky top-0 z-30 flex h-12 items-center gap-2 border-b border-linea bg-white/95 px-2 backdrop-blur lg:hidden">
        <button
          ref={boton}
          onClick={() => setAbierto(true)}
          aria-label="Abrir menú"
          aria-expanded={abierto}
          aria-controls="menu-movil"
          className="presionable grid size-10 place-items-center rounded-xl text-tinta hover:bg-morado-50"
        >
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <path d="M4 7h16M4 12h16M4 17h10" />
          </svg>
        </button>
        <Link href={props.rol === "admin" ? "/admin" : "/"} className="text-[17px]"><Logo /></Link>
        <span className={`ml-auto mr-1 rounded-md px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${COLOR_ROL_CLARO[props.rol]}`}>
          {props.nombreRol}
        </span>
      </header>

      <div className={`fixed inset-0 z-40 lg:hidden ${abierto ? "" : "pointer-events-none"}`} aria-hidden={!abierto}>
        <div
          onClick={() => setAbierto(false)}
          className={`absolute inset-0 bg-noche/50 transition-opacity duration-200 ${abierto ? "opacity-100" : "opacity-0"}`}
        />
        <div
          id="menu-movil"
          role="dialog"
          aria-modal="true"
          aria-label="Menú"
          inert={!abierto}
          className={`absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col bg-noche px-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-6 transition-transform duration-250 ease-[var(--ease-out)] ${
            abierto ? "translate-x-0" : "-translate-x-full"
          }`}
        >
          <Menu {...props} alNavegar={() => setAbierto(false)} />
        </div>
      </div>
    </>
  );
}
