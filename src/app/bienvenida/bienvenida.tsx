"use client";

import { useState } from "react";
import Link from "next/link";
import { terminarBienvenida } from "./acciones";
import { AVISOS } from "@/contenido/avisos";
import { Logo } from "@/components/navegacion";
import { IconoAtras, IconoCandado, IconoEscudo, IconoNodos, IconoEngranaje } from "@/components/iconos";
import { MarcaBorrador, estiloBoton, estiloBotonSecundario } from "@/components/ui";

const PANTALLAS = [
  {
    Icono: IconoNodos,
    titulo: "Encuentra con quién construir",
    texto:
      "MatchIng reúne en un solo lugar equipos de proyecto, semilleros, oportunidades de egresados y empresas aliadas, e intercambios de Ingeniería Javeriana.",
  },
  {
    Icono: IconoEngranaje,
    titulo: "Así funcionan los matches",
    texto:
      "Comparamos tus intereses, habilidades, horarios y programa con cada oportunidad. Te mostramos las más afines primero y te decimos por qué coinciden. Desliza a la derecha si te interesa y a la izquierda si no.",
  },
  { Icono: IconoEscudo, titulo: AVISOS.comoUsamosTusDatos.titulo, texto: "" },
];

export function Bienvenida({ versionAviso, requiereConsentimiento }: { versionAviso: string; requiereConsentimiento: boolean }) {
  const [paso, setPaso] = useState(0);
  const [acepto, setAcepto] = useState(false);
  const total = PANTALLAS.length + (requiereConsentimiento ? 1 : 0);
  const enConsentimiento = paso === PANTALLAS.length;
  const pantalla = PANTALLAS[paso];

  return (
    <div className="fondo-plano fixed inset-0 z-50 overflow-y-auto">
      <div className="mx-auto flex min-h-dvh max-w-md flex-col px-6 pb-8 pt-6">
        <div className="flex items-center justify-between">
          <Logo />
          <span className="font-mono text-xs text-gris">{paso + 1} / {total}</span>
        </div>
        <div className="mt-4 flex gap-1.5" aria-hidden="true">
          {Array.from({ length: total }, (_, i) => (
            <span key={i} className={`h-1 flex-1 rounded-full transition-colors duration-200 ${i <= paso ? "bg-morado" : "bg-linea"}`} />
          ))}
        </div>

        <form action={terminarBienvenida} className="flex flex-1 flex-col">
          <input type="hidden" name="aviso_version" value={versionAviso} />
          <input type="hidden" name="requiere_consentimiento" value={requiereConsentimiento ? "si" : "no"} />

          <div key={paso} className="deslizar flex flex-1 flex-col justify-center py-10" aria-live="polite">
            {!enConsentimiento ? (
              <>
                <span className="mb-6 grid size-16 place-items-center rounded-2xl bg-white text-morado shadow-[0_8px_20px_-10px_rgba(34,29,82,.4)]">
                  <pantalla.Icono tam={34} />
                </span>
                <h1 className="text-[28px] font-bold leading-tight tracking-tight">{pantalla.titulo}</h1>
                {pantalla.texto && <p className="mt-3 text-[15px] leading-relaxed text-gris">{pantalla.texto}</p>}
                {paso === 2 && (
                  <div className="mt-4 rounded-2xl border border-linea bg-white p-4">
                    <MarcaBorrador />
                    <ul className="mt-3 space-y-2.5 text-sm text-tinta">
                      {AVISOS.comoUsamosTusDatos.puntos.map((p) => (
                        <li key={p} className="flex gap-2.5">
                          <span className="mt-0.5 text-morado"><IconoCandado tam={16} /></span>
                          {p}
                        </li>
                      ))}
                    </ul>
                    <Link href="/aviso" target="_blank" className="mt-3 inline-block text-sm font-medium text-morado underline">
                      Leer el aviso completo
                    </Link>
                  </div>
                )}
              </>
            ) : (
              <>
                <h1 className="text-[28px] font-bold leading-tight tracking-tight">Antes de empezar</h1>
                <p className="mt-3 text-[15px] leading-relaxed text-gris">
                  Para usar MatchIng necesitamos tu autorización para tratar tus datos personales.
                </p>
                <div className="mt-4 rounded-2xl border border-linea bg-white p-4">
                  <MarcaBorrador />
                  <label className="mt-3 flex cursor-pointer items-start gap-3 text-sm">
                    <input
                      type="checkbox"
                      name="acepto"
                      value="si"
                      required
                      checked={acepto}
                      onChange={(e) => setAcepto(e.target.checked)}
                      className="mt-0.5 size-5 shrink-0 accent-[var(--morado)]"
                    />
                    <span>
                      {AVISOS.casillaConsentimiento(versionAviso)}{" "}
                      <Link href="/aviso" target="_blank" className="font-medium text-morado underline">Ver aviso</Link>
                    </span>
                  </label>
                  <p className="mt-3 text-xs text-gris">
                    {AVISOS.canalReclamos.titulo}: {AVISOS.canalReclamos.valor}
                  </p>
                </div>
              </>
            )}
          </div>

          <div className="flex gap-3">
            {paso > 0 && (
              <button key="anterior" type="button" onClick={() => setPaso(paso - 1)} className={estiloBotonSecundario} aria-label="Anterior">
                <IconoAtras tam={18} />
              </button>
            )}
            {paso < total - 1 ? (
              <button key="siguiente" type="button" onClick={() => setPaso(paso + 1)} className={`${estiloBoton} flex-1`}>
                Siguiente
              </button>
            ) : (
              <button key="terminar" type="submit" disabled={enConsentimiento && !acepto} className={`${estiloBoton} flex-1`}>
                {enConsentimiento ? "Aceptar y continuar" : "Empezar"}
              </button>
            )}
          </div>
          {paso < total - 1 && (
            <button type="submit" formNoValidate={!requiereConsentimiento} onClick={(e) => { if (requiereConsentimiento) { e.preventDefault(); setPaso(total - 1); } }} className="mt-3 text-sm text-gris hover:text-tinta">
              Saltar
            </button>
          )}
        </form>
      </div>
    </div>
  );
}
