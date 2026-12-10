"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CLAVES, leerLista, quitar } from "@/lib/local";
import type { Tarjeta } from "../descubrir/tipos";
import { Puntaje } from "@/components/ui";

/** Personas marcadas con «Me interesa» en Descubrir. En el demo viven en este navegador. */
export function Candidatos() {
  const [lista, setLista] = useState<Tarjeta[]>([]);
  useEffect(() => setLista(leerLista<Tarjeta>(CLAVES.candidatos)), []);
  if (lista.length === 0) return null;

  return (
    <section className="mt-10">
      <h2 className="text-lg font-semibold">Candidatos para tus publicaciones</h2>
      <p className="mb-3 text-sm text-gris">Guardados solo en este navegador. Invitar a alguien llegará con una próxima versión.</p>
      <ul className="grid gap-3 sm:grid-cols-2">
        {lista.map((c) => (
          <li key={c.clave} className="rounded-2xl border border-linea bg-white p-4">
            <div className="flex items-center justify-between gap-2">
              <p className="font-semibold">{c.titulo}</p>
              <Puntaje valor={c.puntaje} />
            </div>
            <p className="text-xs text-gris">{c.meta}</p>
            <p className="mt-1 text-sm">para <Link href={c.href} className="font-medium text-morado hover:underline">{c.paraPublicacion}</Link></p>
            <button
              onClick={() => { quitar(CLAVES.candidatos, c.clave); setLista((l) => l.filter((x) => x.clave !== c.clave)); }}
              className="mt-2 text-xs text-gris hover:text-peligro hover:underline"
            >
              Quitar
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
