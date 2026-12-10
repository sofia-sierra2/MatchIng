"use client";

import { startTransition, useActionState, useEffect, useId, useMemo } from "react";
import { postular, type EstadoFormulario } from "@/app/oportunidades/acciones";
import { AVISOS } from "@/contenido/avisos";
import { IconoCandado } from "@/components/iconos";
import { estiloBoton, estiloBotonSecundario, estiloCampo } from "@/components/ui";

export interface DatosPostulante {
  nombre: string;
  correo: string;
  semestre: number;
}

/** Formulario de postulación. Se usa en el detalle y en la hoja que abre «Me interesa» en Descubrir. */
export function FormularioPostulacion({
  oportunidadId,
  pideHojaVida,
  inicial,
  alEnviar,
  alCancelar,
}: {
  oportunidadId: string;
  pideHojaVida: boolean;
  inicial: DatosPostulante;
  alEnviar?: () => void;
  alCancelar?: () => void;
}) {
  const [estado, enviar, enviando] = useActionState<EstadoFormulario, FormData>(
    useMemo(() => postular.bind(null, oportunidadId), [oportunidadId]),
    {},
  );
  const id = useId();

  useEffect(() => {
    if (estado.ok) alEnviar?.();
  }, [estado.ok, alEnviar]);

  if (estado.ok && !alEnviar) {
    return <p role="status" className="rounded-xl bg-morado-50 p-3 text-sm">Listo, enviaste tu postulación. Te avisaremos cuando te respondan.</p>;
  }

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
        <span className="text-sm font-medium">Nombre completo</span>
        <input name="nombre_completo" required minLength={3} maxLength={120} defaultValue={inicial.nombre} autoComplete="name" className={estiloCampo} />
      </label>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block space-y-1">
          <span className="text-sm font-medium">Correo de contacto</span>
          <input name="correo_contacto" type="email" required defaultValue={inicial.correo} autoComplete="email" className={estiloCampo} />
        </label>
        <label className="block space-y-1">
          <span className="text-sm font-medium">Teléfono</span>
          <input name="telefono" type="tel" required inputMode="tel" pattern="\+?[0-9 ]{7,20}" placeholder="300 123 4567" autoComplete="tel" className={estiloCampo} />
        </label>
      </div>
      <label className="block space-y-1">
        <span className="block text-sm font-medium">Semestre</span>
        <input name="semestre" type="number" required min={1} max={12} defaultValue={inicial.semestre} className={`${estiloCampo} block max-w-28`} />
      </label>
      <label className="block space-y-1">
        <span className="text-sm font-medium">¿Por qué te interesa?</span>
        <textarea name="motivo" required minLength={20} maxLength={1000} rows={4} placeholder="Qué te llama la atención, qué puedes aportar y qué esperas aprender." className={estiloCampo} />
      </label>
      <label className="block space-y-1">
        <span className="text-sm font-medium">Hoja de vida (PDF, máx. 5 MB){pideHojaVida ? "" : " · opcional"}</span>
        <input
          name="hoja_vida" type="file" accept="application/pdf" required={pideHojaVida}
          className="block w-full text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-morado-50 file:px-3 file:py-2 file:font-medium file:text-morado"
        />
      </label>

      <p id={`${id}-aviso`} className="flex gap-1.5 text-xs text-gris">
        <span className="mt-px shrink-0"><IconoCandado tam={14} /></span> {AVISOS.postulacion}
      </p>
      {estado.error && <p role="alert" className="text-sm text-peligro">{estado.error}</p>}
      <div className="flex gap-2">
        {alCancelar && <button type="button" onClick={alCancelar} className={estiloBotonSecundario}>Cancelar</button>}
        <button disabled={enviando} aria-describedby={`${id}-aviso`} className={`${estiloBoton} flex-1`}>
          {enviando ? "Enviando…" : "Enviar postulación"}
        </button>
      </div>
    </form>
  );
}
