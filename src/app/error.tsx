"use client";

import { EstadoError, estiloBotonAmarillo } from "@/components/ui";

export default function ErrorPagina({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="mx-auto max-w-md pt-6">
      <EstadoError
        titulo="No pudimos cargar esta pantalla"
        texto="Revisa tu conexión e inténtalo de nuevo. No perdiste nada."
        accion={<button onClick={reset} className={estiloBotonAmarillo}>Reintentar</button>}
      />
    </div>
  );
}
