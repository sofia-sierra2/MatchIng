"use client";

import { useActionState } from "react";
import { pedirEnlace, verificarCodigo, type EstadoEntrar } from "./acciones";
import { estiloBoton, estiloBotonSecundario, estiloCampo } from "@/components/ui";

const INICIAL: EstadoEntrar = { paso: "correo" };

export function FormularioEntrar() {
  const [enlace, pedir, pidiendo] = useActionState(pedirEnlace, INICIAL);
  const [codigo, verificar, verificando] = useActionState(verificarCodigo, INICIAL);

  if (enlace.paso === "correo") {
    return (
      <form action={pedir} className="mt-6 space-y-3 text-left">
        <label className="block space-y-1">
          <span className="text-sm font-medium">Correo institucional</span>
          <input
            name="correo"
            type="email"
            required
            autoComplete="email"
            inputMode="email"
            placeholder="nombre@javeriana.edu.co"
            defaultValue={enlace.correo}
            aria-describedby={enlace.error ? "error-correo" : undefined}
            className={estiloCampo}
          />
        </label>
        {enlace.error && <p id="error-correo" role="alert" className="text-sm text-peligro">{enlace.error}</p>}
        <button disabled={pidiendo} className={`${estiloBoton} w-full`}>
          {pidiendo ? "Enviando…" : "Enviarme el enlace"}
        </button>
      </form>
    );
  }

  return (
    <div className="mt-6 space-y-4 text-left">
      <p role="status" className="rounded-lg bg-morado-50 p-3 text-sm text-tinta">
        {enlace.aviso ?? (
          <>Te enviamos un enlace a <strong>{enlace.correo}</strong>. Ábrelo en este mismo navegador o escribe el código de 6 dígitos.</>
        )}
      </p>
      <form action={verificar} className="space-y-3">
        <input type="hidden" name="correo" value={enlace.correo} />
        <label className="block space-y-1">
          <span className="text-sm font-medium">Código</span>
          <input
            name="codigo"
            required
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="[0-9]{6}"
            maxLength={6}
            aria-describedby={codigo.error ? "error-codigo" : undefined}
            className={`${estiloCampo} tracking-widest`}
          />
        </label>
        {codigo.error && <p id="error-codigo" role="alert" className="text-sm text-peligro">{codigo.error}</p>}
        <button disabled={verificando} className={`${estiloBoton} w-full`}>
          {verificando ? "Verificando…" : "Entrar"}
        </button>
      </form>
      <a href="/entrar" className={`${estiloBotonSecundario} block w-full text-center`}>Usar otro correo</a>
    </div>
  );
}
