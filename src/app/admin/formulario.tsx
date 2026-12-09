"use client";

import { startTransition, useActionState } from "react";
import { TIPOS, type Tipo } from "@/lib/datos";
import { estiloBoton, estiloCampo } from "@/components/ui";
import { autorizarPublicador, type EstadoAdmin } from "./acciones";

const POR_DEFECTO: Tipo[] = ["equipo", "proyecto", "semillero"];

export function FormularioAutorizar() {
  const [estado, enviar, enviando] = useActionState<EstadoAdmin, FormData>(autorizarPublicador, {});
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const datos = new FormData(e.currentTarget);
        startTransition(() => enviar(datos));
      }}
      className="space-y-3"
    >
      <label className="block space-y-1">
        <span className="text-sm font-medium">Correo institucional</span>
        <input name="correo" type="email" required placeholder="nombre@javeriana.edu.co" className={estiloCampo} />
      </label>
      <label className="block space-y-1">
        <span className="text-sm font-medium">Semillero, grupo u organización</span>
        <input name="organizacion" required minLength={2} maxLength={120} placeholder="Ej.: Semillero de robótica móvil" className={estiloCampo} />
      </label>
      <fieldset>
        <legend className="mb-1.5 text-sm font-medium">Puede publicar</legend>
        <div className="flex flex-wrap gap-2">
          {(Object.keys(TIPOS) as Tipo[]).map((t) => (
            <label key={t} className="cursor-pointer">
              <input type="checkbox" name="tipos" value={t} defaultChecked={POR_DEFECTO.includes(t)} className="peer sr-only" />
              <span className="inline-block rounded-lg border border-linea px-3 py-1.5 text-[13px] transition-colors duration-150 peer-checked:border-azul peer-checked:bg-azul peer-checked:text-white peer-focus-visible:outline peer-focus-visible:outline-3 peer-focus-visible:outline-amarillo">
                {TIPOS[t]}
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      {estado.error && <p role="alert" className="text-sm text-peligro">{estado.error}</p>}
      {estado.ok && <p role="status" className="text-sm text-exito">{estado.ok}</p>}
      <button disabled={enviando} className={`${estiloBoton} w-full`}>{enviando ? "Autorizando…" : "Autorizar"}</button>
    </form>
  );
}
