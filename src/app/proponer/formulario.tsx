"use client";

import { startTransition, useActionState, useState } from "react";
import { TIPOS_PROPUESTA, type TipoPropuesta } from "@/lib/propuestas";
import { AVISOS } from "@/contenido/avisos";
import { IconoCandado, IconoCheck } from "@/components/iconos";
import { estiloBoton, estiloBotonSecundario, estiloCampo } from "@/components/ui";
import { enviarPropuesta, type EstadoPropuesta } from "./acciones";

export function FormularioPropuesta({ tipoInicial }: { tipoInicial: TipoPropuesta }) {
  const [estado, enviar, enviando] = useActionState<EstadoPropuesta, FormData>(enviarPropuesta, {});
  const [tipo, setTipo] = useState<TipoPropuesta>(tipoInicial);

  if (estado.ok) {
    return (
      <div role="status" className="aparecer rounded-2xl border border-linea bg-white p-6 text-center">
        <span className="mx-auto grid size-12 place-items-center rounded-full bg-exito text-white"><IconoCheck tam={24} /></span>
        <p className="mt-3 font-semibold">¡Gracias! Tu propuesta llegó.</p>
        <p className="mt-1 text-sm text-gris">La revisamos con la Facultad. Puedes ver su estado aquí abajo.</p>
        {/* Navegación completa para empezar con el formulario limpio. */}
        <a href="/proponer" className={`${estiloBotonSecundario} mt-4`}>Enviar otra</a>
      </div>
    );
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const datos = new FormData(e.currentTarget);
        startTransition(() => enviar(datos));
      }}
      className="space-y-5 rounded-2xl border border-linea bg-white p-5 shadow-[0_1px_2px_rgba(34,29,82,.05)]"
    >
      <fieldset>
        <legend className="mb-2 text-sm font-medium">¿De qué se trata?</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {(Object.keys(TIPOS_PROPUESTA) as TipoPropuesta[]).map((t) => (
            <label key={t} className="presionable cursor-pointer">
              <input type="radio" name="tipo" value={t} checked={tipo === t} onChange={() => setTipo(t)} className="peer sr-only" />
              <span className="block h-full rounded-xl border border-linea p-3 transition-colors duration-150 peer-checked:border-morado peer-checked:bg-morado-50 peer-focus-visible:outline peer-focus-visible:outline-3 peer-focus-visible:outline-amarillo">
                <span className="block text-sm font-semibold">{TIPOS_PROPUESTA[t].etiqueta}</span>
                <span className="block text-xs text-gris">{TIPOS_PROPUESTA[t].ayuda}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      <label className="block space-y-1">
        <span className="text-sm font-medium">{tipo === "publicar" ? "¿Qué semillero, proyecto o grupo representas?" : "Título"}</span>
        <input
          name="titulo" required minLength={5} maxLength={120} className={estiloCampo}
          placeholder={tipo === "tema" ? "Ej.: Computación cuántica" : tipo === "publicar" ? "Ej.: Semillero de robótica móvil" : "En pocas palabras"}
        />
      </label>
      <label className="block space-y-1">
        <span className="text-sm font-medium">Cuéntanos más</span>
        <textarea
          name="mensaje" required minLength={20} maxLength={2000} rows={5} className={estiloCampo}
          placeholder={tipo === "publicar" ? "Tu rol, quién avala el grupo (profesor o director) y qué quieres publicar." : "Qué te gustaría, por qué y si conoces a alguien interesado."}
        />
      </label>
      <p className="flex gap-1.5 text-xs text-gris"><span className="mt-px shrink-0"><IconoCandado tam={14} /></span> {AVISOS.propuesta}</p>
      {estado.error && <p role="alert" className="text-sm text-peligro">{estado.error}</p>}
      <button disabled={enviando} className={`${estiloBoton} w-full sm:w-auto`}>{enviando ? "Enviando…" : "Enviar a la Facultad"}</button>
    </form>
  );
}
