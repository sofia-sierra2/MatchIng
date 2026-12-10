"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CLAVES, leerLista, quitar } from "@/lib/local";
import type { Tarjeta } from "../descubrir/tipos";
import { DistintivoTipo } from "@/components/tipos";

/** Tarjetas guardadas en Descubrir (↑). En el demo viven en este navegador. */
export function Guardadas() {
  const [lista, setLista] = useState<Tarjeta[] | null>(null);
  useEffect(() => setLista(leerLista<Tarjeta>(CLAVES.guardadas)), []);

  if (lista === null) return <div className="esqueleto h-16 w-full" />;
  if (lista.length === 0) return <p className="text-sm text-gris">Desliza hacia arriba en Descubrir para guardar algo y verlo después.</p>;
  return (
    <ul className="space-y-3">
      {lista.map((t) => (
        <li key={t.clave} className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <DistintivoTipo tipo={t.tipo} />
            <Link href={t.href} className="mt-0.5 block text-sm font-medium hover:text-morado">{t.titulo}</Link>
          </div>
          <button
            onClick={() => { quitar(CLAVES.guardadas, t.clave); setLista((l) => (l ?? []).filter((x) => x.clave !== t.clave)); }}
            className="shrink-0 text-xs text-gris hover:text-peligro hover:underline"
          >
            Quitar
          </button>
        </li>
      ))}
    </ul>
  );
}
