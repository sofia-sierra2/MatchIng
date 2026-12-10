"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { IconoBrujula, IconoLista, IconoMas, IconoNodos, IconoPersona, IconoSalir } from "./iconos";

const enlaces = (puedePublicar: boolean) => [
  { href: "/", etiqueta: "Descubrir", largo: "Descubrir", Icono: IconoBrujula },
  { href: "/explorar", etiqueta: "Explorar", largo: "Explorar", Icono: IconoLista },
  // Solo quien tiene autorización publica; los demás proponen ideas a la Facultad.
  puedePublicar
    ? { href: "/oportunidades/nueva", etiqueta: "Crear", largo: "Crear oportunidad", Icono: IconoMas, destacado: true }
    : { href: "/proponer", etiqueta: "Proponer", largo: "Proponer una idea", Icono: IconoMas, destacado: true },
  { href: "/conexiones", etiqueta: "Conexiones", largo: "Conexiones", Icono: IconoNodos },
  { href: "/perfil", etiqueta: "Perfil", largo: "Perfil", Icono: IconoPersona },
];

function activo(ruta: string, href: string) {
  if (href === "/") return ruta === "/";
  if (href === "/explorar") return ruta.startsWith("/explorar") || (ruta.startsWith("/oportunidades/") && !ruta.endsWith("/nueva"));
  return ruta.startsWith(href);
}

export function Logo() {
  return (
    <span className="text-xl font-bold tracking-tight">
      <span className="text-azul">Match</span>
      <span className="ml-0.5 rounded-md bg-amarillo px-1 text-tinta">Ing</span>
    </span>
  );
}

/** Barra lateral en escritorio (≥ 1024 px) y barra inferior en el celular. */
export function Navegacion({ salir, puedePublicar }: { salir: () => Promise<void>; puedePublicar: boolean }) {
  const ruta = usePathname();
  const ENLACES = enlaces(puedePublicar);

  return (
    <>
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col border-r border-linea bg-white px-4 py-6 lg:flex">
        <Link href="/" className="mb-8 px-3"><Logo /></Link>
        <nav aria-label="Principal" className="flex flex-1 flex-col gap-1">
          {ENLACES.map(({ href, largo, Icono, destacado }) => {
            const es = activo(ruta, href);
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
          {ENLACES.map(({ href, etiqueta, Icono, destacado }) => {
            const es = activo(ruta, href);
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
