"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const PESTANAS = [
  { href: "/admin", etiqueta: "Resumen" },
  { href: "/admin/permisos", etiqueta: "Permisos" },
  { href: "/admin/propuestas", etiqueta: "Propuestas" },
  { href: "/admin/oportunidades", etiqueta: "Convocatorias" },
  { href: "/admin/actividad", etiqueta: "Actividad" },
];

export function PestanasAdmin() {
  const ruta = usePathname();
  return (
    <nav aria-label="Secciones de administración" className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
      <ul className="inline-flex gap-1 rounded-xl border border-linea bg-white p-1">
        {PESTANAS.map((p) => {
          const es = p.href === "/admin" ? ruta === "/admin" : ruta.startsWith(p.href);
          return (
            <li key={p.href}>
              <Link
                href={p.href}
                aria-current={es ? "page" : undefined}
                className={`presionable block whitespace-nowrap rounded-lg px-3.5 py-1.5 text-sm font-medium transition-colors duration-150 ${es ? "bg-tinta text-white" : "text-gris hover:text-tinta"}`}
              >
                {p.etiqueta}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
