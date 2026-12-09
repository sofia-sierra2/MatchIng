"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ComponentType } from "react";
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

export function Logo() {
  return (
    <span className="text-xl font-bold tracking-tight">
      <span className="text-azul">Match</span>
      <span className="ml-0.5 rounded-md bg-amarillo px-1 text-tinta">Ing</span>
    </span>
  );
}

const COLOR_ROL: Record<Rol, string> = {
  admin: "bg-tinta text-white",
  publicador: "bg-amarillo text-tinta",
  estudiante: "bg-azul-50 text-azul-oscuro",
};

/** Barra lateral en escritorio (≥ 1024 px) y barra inferior en el celular. Cada rol ve su propio menú. */
export function Navegacion({
  salir,
  enlaces,
  rol,
  nombreRol,
  detalleRol,
}: {
  salir: () => Promise<void>;
  enlaces: Enlace[];
  rol: Rol;
  nombreRol: string;
  detalleRol: string;
}) {
  const ruta = usePathname();
  const activo = hrefActivo(ruta, enlaces);
  const movil = enlaces.filter((e) => e.movil);

  return (
    <>
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col border-r border-linea bg-white px-4 py-6 lg:flex">
        <Link href={rol === "admin" ? "/admin" : "/"} className="mb-4 px-3"><Logo /></Link>
        <div className="mb-6 px-3">
          <span className={`inline-block rounded-md px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide ${COLOR_ROL[rol]}`}>{nombreRol}</span>
          {detalleRol !== nombreRol && <p className="mt-1 truncate text-xs text-gris" title={detalleRol}>{detalleRol}</p>}
        </div>
        <nav aria-label="Principal" className="flex flex-1 flex-col gap-1">
          {enlaces.map(({ href, largo, icono, destacado }) => {
            const es = activo === href;
            const Icono = ICONOS[icono];
            return (
              <Link
                key={href}
                href={href}
                aria-current={es ? "page" : undefined}
                className={`presionable flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors duration-150 ${
                  es ? "bg-azul-50 text-azul-oscuro" : destacado ? "text-tinta" : "text-gris hover:bg-azul-50/60 hover:text-tinta"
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
          <button className="presionable flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-gris hover:text-tinta">
            <IconoSalir /> Salir
          </button>
        </form>
      </aside>

      <nav
        aria-label="Principal"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-linea bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden"
      >
        <ul className="mx-auto grid max-w-md grid-cols-5">
          {movil.map(({ href, etiqueta, icono, destacado }) => {
            const es = activo === href;
            const Icono = ICONOS[icono];
            return (
              <li key={href}>
                <Link
                  href={href}
                  aria-current={es ? "page" : undefined}
                  className={`presionable flex min-h-14 flex-col items-center justify-center gap-0.5 text-[11px] font-medium ${es ? "text-azul" : "text-gris"}`}
                >
                  {destacado ? (
                    <span className="-mt-5 grid size-11 place-items-center rounded-2xl bg-amarillo text-tinta shadow-[0_6px_14px_-4px_rgba(245,184,0,.7)]">
                      <Icono tam={22} />
                    </span>
                  ) : (
                    <Icono tam={22} />
                  )}
                  {etiqueta}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </>
  );
}
