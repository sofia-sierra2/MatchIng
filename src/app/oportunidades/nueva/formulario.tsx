"use client";

import { startTransition, useActionState, useId, useState } from "react";
import { MODALIDADES, PROGRAMAS, type Tipo } from "@/lib/datos";
import { NOMBRE_DIA } from "@/lib/horario";
import { Seccion, estiloBoton, estiloBotonSecundario, estiloCampo } from "@/components/ui";
import { VISUAL_TIPO } from "@/components/tipos";
import { SelectorEtiquetas } from "@/components/selectores";
import { IconoMas, IconoX } from "@/components/iconos";
import { crearOportunidad, type EstadoFormulario } from "../acciones";

/** Empresas, egresados e intercambios suelen pedir hoja de vida. */
const PIDE_HOJA_VIDA: Tipo[] = ["empresa", "egresado", "intercambio"];

function Campo({ etiqueta, children, ayuda, className = "" }: { etiqueta: string; children: React.ReactNode; ayuda?: React.ReactNode; className?: string }) {
  return (
    <label className={`block space-y-1 ${className}`}>
      <span className="text-sm font-medium text-tinta">{etiqueta}</span>
      {children}
      {ayuda && <span className="block text-xs text-gris">{ayuda}</span>}
    </label>
  );
}

export function FormularioOportunidad({ tipos, etiquetas, admin }: { tipos: Tipo[]; etiquetas: { id: number; nombre: string }[]; admin: boolean }) {
  const [estado, enviar, enviando] = useActionState<EstadoFormulario, FormData>(crearOportunidad, {});
  const [tipo, setTipo] = useState<Tipo>(tipos[0]);
  const [modalidad, setModalidad] = useState<keyof typeof MODALIDADES>("presencial");
  const [pideHoja, setPideHoja] = useState(PIDE_HOJA_VIDA.includes(tipos[0]));
  const [descripcion, setDescripcion] = useState("");
  const [bloques, setBloques] = useState([{ id: 0 }]);
  const idError = useId();

  return (
    <form
      // Se envía a mano para que React no vacíe el formulario si hay un error.
      onSubmit={(e) => {
        e.preventDefault();
        const datos = new FormData(e.currentTarget);
        startTransition(() => enviar(datos));
      }}
      aria-describedby={estado.error ? idError : undefined}
      className="space-y-6"
    >
      <fieldset className="rounded-2xl border border-linea bg-white p-5 shadow-[0_1px_2px_rgba(34,29,82,.05)]">
        <legend className="sr-only">Tipo</legend>
        <p className="mb-3 text-base font-semibold">¿Qué quieres publicar?</p>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {tipos.map((t) => {
            const { Icono, color, etiqueta } = VISUAL_TIPO[t];
            return (
              <label key={t} className="presionable cursor-pointer">
                <input
                  type="radio" name="tipo" value={t} checked={tipo === t} required className="peer sr-only"
                  onChange={() => { setTipo(t); setPideHoja(PIDE_HOJA_VIDA.includes(t)); }}
                />
                <span className="flex items-center gap-2.5 rounded-xl border border-linea p-3 text-sm font-medium transition-colors duration-150 peer-checked:border-morado peer-checked:bg-morado-50 peer-focus-visible:outline peer-focus-visible:outline-3 peer-focus-visible:outline-amarillo">
                  <span className="grid size-8 place-items-center rounded-lg text-white" style={{ background: color }}><Icono tam={18} /></span>
                  {etiqueta}
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>

      <Seccion titulo="De qué se trata">
        <div className="grid gap-4">
          <Campo etiqueta="Título">
            <input name="titulo" required minLength={5} maxLength={120} placeholder="Ej.: Semillero de robótica móvil busca integrantes" className={estiloCampo} />
          </Campo>
          <Campo
            etiqueta="Descripción"
            ayuda={<span className={descripcion.length > 0 && descripcion.length < 80 ? "text-peligro" : ""}>Qué van a hacer, qué aprende quien entre y cómo trabajan. Mínimo 80 caracteres · <span className="font-mono">{descripcion.length}</span>/4000</span>}
          >
            <textarea name="descripcion" required minLength={80} maxLength={4000} rows={6} value={descripcion} onChange={(e) => setDescripcion(e.target.value)} className={estiloCampo} />
          </Campo>
          <Campo etiqueta="Requisitos" ayuda="Uno por línea. Ej.: «Haber visto Programación Avanzada», «Disponibilidad de 4 horas semanales».">
            <textarea name="requisitos" required rows={4} maxLength={2000} className={estiloCampo} />
          </Campo>
          <div>
            <p className="mb-2 text-sm font-medium">Temas que aborda</p>
            <SelectorEtiquetas nombre="intereses" etiquetas={etiquetas} />
          </div>
          <div>
            <p className="mb-2 text-sm font-medium">Habilidades necesarias</p>
            <SelectorEtiquetas nombre="habilidades" etiquetas={etiquetas} />
          </div>
        </div>
      </Seccion>

      <Seccion titulo="Cuándo y dónde">
        <div className="space-y-5">
          <div>
            <p className="mb-2 text-sm font-medium">Horario</p>
            <ul className="space-y-2">
              {bloques.map((b, i) => (
                <li key={b.id} className="grid grid-cols-[1fr_auto] gap-2 sm:grid-cols-[1.2fr_1fr_1fr_auto]">
                  <label className="col-span-2 sm:col-span-1">
                    <span className="sr-only">Día del horario {i + 1}</span>
                    <select name="horario_dia" required defaultValue="" className={estiloCampo}>
                      <option value="" disabled>Día</option>
                      {NOMBRE_DIA.map((d, n) => <option key={d} value={n + 1}>{d}</option>)}
                    </select>
                  </label>
                  <div className="col-span-2 grid grid-cols-[1fr_1fr_auto] gap-2 sm:col-span-3">
                    <label><span className="sr-only">Desde</span><input name="horario_inicio" type="time" required step={900} className={estiloCampo} aria-label={`Hora de inicio del horario ${i + 1}`} /></label>
                    <label><span className="sr-only">Hasta</span><input name="horario_fin" type="time" required step={900} className={estiloCampo} aria-label={`Hora de fin del horario ${i + 1}`} /></label>
                    <button
                      type="button"
                      onClick={() => setBloques((l) => l.filter((x) => x.id !== b.id))}
                      disabled={bloques.length === 1}
                      aria-label={`Quitar horario ${i + 1}`}
                      className={`${estiloBotonSecundario} px-2.5 disabled:opacity-30`}
                    >
                      <IconoX tam={16} />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
            <button
              type="button"
              onClick={() => setBloques((l) => [...l, { id: Math.max(...l.map((x) => x.id)) + 1 }])}
              disabled={bloques.length >= 14}
              className={`${estiloBotonSecundario} mt-2`}
            >
              <IconoMas tam={16} /> Agregar otro día u horario
            </button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Campo etiqueta="Modalidad">
              <select name="modalidad" required value={modalidad} onChange={(e) => setModalidad(e.target.value as keyof typeof MODALIDADES)} className={estiloCampo}>
                {Object.entries(MODALIDADES).map(([v, t]) => <option key={v} value={v}>{t}</option>)}
              </select>
            </Campo>
            {modalidad !== "virtual" && (
              <Campo etiqueta="Lugar" ayuda="Edificio y salón, o dirección">
                <input name="lugar" required minLength={3} maxLength={200} placeholder="Ej.: Edificio José Gabriel Maldonado, lab. 302" className={estiloCampo} />
              </Campo>
            )}
            <Campo etiqueta="Inicio de la convocatoria">
              <input name="fecha_inicio" type="date" required className={estiloCampo} />
            </Campo>
            <Campo etiqueta="Cierre de la convocatoria">
              <input name="fecha_cierre" type="date" required className={estiloCampo} />
            </Campo>
            <Campo etiqueta="Cupos">
              <input name="cupos" type="number" required min={1} max={500} className={estiloCampo} />
            </Campo>
          </div>
        </div>
      </Seccion>

      <Seccion titulo="A quién va dirigida">
        <div className="grid gap-4 sm:grid-cols-3">
          <Campo etiqueta="Descripción del público" className="sm:col-span-3" ayuda="Ej.: «Estudiantes de Sistemas o Electrónica desde 5.º semestre con interés en visión por computador».">
            <textarea name="dirigida_a" required minLength={10} maxLength={300} rows={2} className={estiloCampo} />
          </Campo>
          <Campo etiqueta="Programa">
            <select name="programa_objetivo" className={estiloCampo}>
              <option value="">Todos</option>
              {PROGRAMAS.map((p) => <option key={p}>{p}</option>)}
            </select>
          </Campo>
          <Campo etiqueta="Desde semestre">
            <input name="semestre_min" type="number" min={1} max={12} className={estiloCampo} />
          </Campo>
          <Campo etiqueta="Hasta semestre">
            <input name="semestre_max" type="number" min={1} max={12} className={estiloCampo} />
          </Campo>
        </div>
      </Seccion>

      <Seccion titulo="Postulación">
        <p className="text-sm text-gris">Quien se postule siempre envía nombre completo, correo, teléfono, semestre y por qué le interesa.</p>
        <label className="mt-4 flex cursor-pointer items-start gap-3">
          <input type="checkbox" name="pide_hoja_vida" checked={pideHoja} onChange={(e) => setPideHoja(e.target.checked)} className="mt-0.5 size-5 accent-morado" />
          <span className="text-sm">
            <span className="font-medium">Pedir hoja de vida (PDF)</span>
            <span className="block text-xs text-gris">Recomendado para prácticas, empresas y egresados.</span>
          </span>
        </label>
        {admin && (
          <Campo etiqueta="Enlace externo" ayuda="Opcional. Debe empezar por https://" className="mt-4">
            <input name="enlace_externo" type="url" pattern="https://.*" className={estiloCampo} />
          </Campo>
        )}
      </Seccion>

      <div className="sticky bottom-4 z-10 flex flex-col items-end gap-2 lg:bottom-6">
        {estado.error && (
          <p id={idError} role="alert" className="aparecer w-full rounded-xl border border-[#f3c7c2] bg-[#fef6f5] px-3.5 py-2.5 text-sm text-peligro sm:w-auto">
            {estado.error}
          </p>
        )}
        <button disabled={enviando} className={`${estiloBoton} w-full shadow-[0_10px_24px_-10px_rgba(83,74,183,.8)] sm:w-auto`}>
          {enviando ? "Publicando…" : "Publicar oportunidad"}
        </button>
      </div>
    </form>
  );
}
