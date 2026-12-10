"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useReducedMotion } from "motion/react";
import type { Accion, Tarjeta } from "./tipos";
import { TarjetaArrastrable, type ControlTarjeta, type Modo } from "./tarjeta-arrastrable";
import { ahoraNo, deshacerAhoraNo } from "./acciones";
import { FormularioPostulacion, type DatosPostulante } from "@/components/postulacion";
import { VISUAL_TIPO, type TipoTarjeta } from "@/components/tipos";
import { IconoCheck, IconoDeshacer, IconoGuardar, IconoX } from "@/components/iconos";
import { EstadoVacio, estiloBoton, estiloBotonSecundario } from "@/components/ui";
import { CLAVES, agregar, leerLista, quitar } from "@/lib/local";

/** Tiempo para deshacer antes de que una acción se guarde en la base. */
const ESPERA_MS = 5000;

type Filtro = "todo" | "semillero" | "proyecto" | "equipo" | "empresas" | "intercambio" | "persona";
const FILTROS: { valor: Filtro; etiqueta: string; tipos: TipoTarjeta[] }[] = [
  { valor: "todo", etiqueta: "Todo", tipos: [] },
  { valor: "semillero", etiqueta: "Semilleros", tipos: ["semillero"] },
  { valor: "proyecto", etiqueta: "Proyectos", tipos: ["proyecto"] },
  { valor: "equipo", etiqueta: "Equipos", tipos: ["equipo"] },
  { valor: "empresas", etiqueta: "Empresas y egresados", tipos: ["empresa", "egresado"] },
  { valor: "intercambio", etiqueta: "Intercambios", tipos: ["intercambio"] },
  { valor: "persona", etiqueta: "Personas", tipos: ["persona"] },
];

interface Paso {
  tarjeta: Tarjeta;
  accion: Accion;
  /** pendiente = aún se puede deshacer sin tocar la base. */
  estado: "pendiente" | "guardada";
  temporizador?: ReturnType<typeof setTimeout>;
}

const TEXTO_ACCION: Record<Accion, string> = { interes: "Te interesa", no: "Descartaste", guardar: "Guardaste" };

export function PilaDescubrir({ tarjetas, postulante }: { tarjetas: Tarjeta[]; postulante: DatosPostulante }) {
  const router = useRouter();
  const reducido = useReducedMotion() ?? false;
  const control = useRef<ControlTarjeta>(null);
  const [filtro, setFiltro] = useState<Filtro>("todo");
  const [quitadas, setQuitadas] = useState<Set<string>>(new Set());
  /** Lo guardado en el navegador se lee al montar; mientras tanto, esqueleto. */
  const [ocultasLocal, setOcultasLocal] = useState<Set<string> | null>(null);
  const [historial, setHistorial] = useState<Paso[]>([]);
  const [regreso, setRegreso] = useState<{ clave: string; accion: Accion } | null>(null);
  const [aviso, setAviso] = useState<{ texto: string; deshacer: boolean; id: number } | null>(null);
  const [anuncio, setAnuncio] = useState("");
  /** «Me interesa» en una oportunidad abre la postulación; la tarjeta espera fuera de la pila. */
  const [postulando, setPostulando] = useState<Tarjeta | null>(null);
  const historialRef = useRef<Paso[]>([]);
  historialRef.current = historial;

  useEffect(() => {
    const ocultas = new Set<string>();
    for (const k of [CLAVES.guardadas, CLAVES.candidatos, CLAVES.personasDescartadas]) {
      leerLista<{ clave: string }>(k).forEach((x) => ocultas.add(x.clave));
    }
    setOcultasLocal(ocultas);
  }, []);

  const visibles = useMemo(() => {
    const tipos = FILTROS.find((f) => f.valor === filtro)!.tipos;
    return tarjetas.filter(
      (t) => !quitadas.has(t.clave) && !ocultasLocal?.has(t.clave) && (tipos.length === 0 || tipos.includes(t.tipo)),
    );
  }, [tarjetas, quitadas, ocultasLocal, filtro]);
  const restantesPorFiltro = useMemo(() => {
    const cuenta: Partial<Record<Filtro, number>> = {};
    for (const f of FILTROS) {
      cuenta[f.valor] = tarjetas.filter(
        (t) => !quitadas.has(t.clave) && !ocultasLocal?.has(t.clave) && (f.tipos.length === 0 || f.tipos.includes(t.tipo)),
      ).length;
    }
    return cuenta;
  }, [tarjetas, quitadas, ocultasLocal]);

  const actual = visibles[0];

  const mostrarAviso = (texto: string, deshacer: boolean) => setAviso({ texto, deshacer, id: Date.now() });

  /** Envía a la base un «Ahora no» pendiente o deja la acción como guardada. */
  const confirmar = useCallback(async (paso: Paso) => {
    if (paso.temporizador) clearTimeout(paso.temporizador);
    setHistorial((h) => h.map((p) => (p === paso ? { ...p, estado: "guardada", temporizador: undefined } : p)));
    if (paso.tarjeta.tipo === "persona" || paso.accion !== "no") return;
    const r = await ahoraNo(paso.tarjeta.oportunidadId, paso.tarjeta.puntaje, paso.tarjeta.razones);
    if (!r.ok) {
      // La tarjeta vuelve a la pila para que no se pierda la decisión.
      setQuitadas((q) => {
        const n = new Set(q);
        n.delete(paso.tarjeta.clave);
        return n;
      });
      setHistorial((h) => h.filter((p) => p.tarjeta.clave !== paso.tarjeta.clave));
      mostrarAviso(`${r.error} La tarjeta volvió a la pila.`, false);
    }
  }, []);

  // Al salir de la página o cambiar de pestaña, lo pendiente se guarda de inmediato.
  useEffect(() => {
    const vaciar = () => historialRef.current.filter((p) => p.estado === "pendiente").forEach((p) => confirmar(p));
    const alOcultar = () => document.visibilityState === "hidden" && vaciar();
    document.addEventListener("visibilitychange", alOcultar);
    return () => {
      document.removeEventListener("visibilitychange", alOcultar);
      vaciar();
    };
  }, [confirmar]);

  /** Se llama cuando la tarjeta terminó de salir. */
  const registrar = (tarjeta: Tarjeta, accion: Accion) => {
    historialRef.current.filter((p) => p.estado === "pendiente").forEach((p) => confirmar(p));

    if (tarjeta.tipo !== "persona" && accion === "interes") {
      setQuitadas((q) => new Set(q).add(tarjeta.clave));
      setRegreso(null);
      setPostulando(tarjeta);
      return;
    }

    // Lo que vive en el navegador se aplica ya; deshacer lo revierte.
    if (accion === "guardar") agregar(CLAVES.guardadas, { ...tarjeta, guardadaEn: new Date().toISOString() });
    if (tarjeta.tipo === "persona" && accion === "interes") agregar(CLAVES.candidatos, tarjeta);
    if (tarjeta.tipo === "persona" && accion === "no") agregar(CLAVES.personasDescartadas, { clave: tarjeta.clave });

    const paso: Paso = { tarjeta, accion, estado: "pendiente" };
    paso.temporizador = setTimeout(() => confirmar(paso), ESPERA_MS);
    setQuitadas((q) => new Set(q).add(tarjeta.clave));
    setHistorial((h) => [...h, paso]);
    setRegreso(null);
    const texto =
      tarjeta.tipo === "persona" && accion === "interes"
        ? `Agregaste a ${tarjeta.titulo} a tus candidatos`
        : `${TEXTO_ACCION[accion]} «${tarjeta.titulo}»`;
    mostrarAviso(texto, true);
    setAnuncio(texto);
  };

  /** La postulación se cerró sin enviar: la tarjeta vuelve arriba de la pila. */
  const cancelarPostulacion = () => {
    if (!postulando) return;
    const { clave, titulo } = postulando;
    setQuitadas((q) => {
      const n = new Set(q);
      n.delete(clave);
      return n;
    });
    setRegreso({ clave, accion: "interes" });
    setPostulando(null);
    setAnuncio(`No enviaste la postulación. ${titulo} volvió a la pila`);
  };

  const postulandoRef = useRef<Tarjeta | null>(null);
  postulandoRef.current = postulando;
  const postulacionEnviada = useCallback(() => {
    const tarjeta = postulandoRef.current;
    if (!tarjeta) return;
    setHistorial((h) => [...h, { tarjeta, accion: "interes", estado: "guardada" }]);
    const texto = `Te postulaste a «${tarjeta.titulo}»`;
    setAviso({ texto, deshacer: false, id: Date.now() });
    setAnuncio(texto);
    setPostulando(null);
  }, []);

  const accionar = (accion: Accion, modo: Modo) => {
    if (!actual || postulando) return;
    control.current?.lanzar(accion, modo);
  };

  const deshacer = async () => {
    const paso = historialRef.current.at(-1);
    if (!paso) return;
    const { tarjeta, accion } = paso;

    if (paso.estado === "guardada" && tarjeta.tipo !== "persona" && accion === "interes") {
      mostrarAviso("La postulación ya se envió. Puedes cancelarla en Conexiones.", false);
      return;
    }
    if (paso.temporizador) clearTimeout(paso.temporizador);
    if (paso.estado === "guardada" && tarjeta.tipo !== "persona" && accion === "no") {
      const r = await deshacerAhoraNo(tarjeta.oportunidadId);
      if (!r.ok) return mostrarAviso(r.error, false);
    }
    if (accion === "guardar") quitar(CLAVES.guardadas, tarjeta.clave);
    if (tarjeta.tipo === "persona" && accion === "interes") quitar(CLAVES.candidatos, tarjeta.clave);
    if (tarjeta.tipo === "persona" && accion === "no") quitar(CLAVES.personasDescartadas, tarjeta.clave);

    setHistorial((h) => h.slice(0, -1));
    setQuitadas((q) => {
      const n = new Set(q);
      n.delete(tarjeta.clave);
      return n;
    });
    setRegreso({ clave: tarjeta.clave, accion });
    setAviso(null);
    setAnuncio(`Deshiciste: ${tarjeta.titulo} volvió a la pila`);
  };

  // Teclado: ← Ahora no · → Me interesa · ↑ Guardar · Enter detalle · Z deshacer
  useEffect(() => {
    const alTeclear = (e: KeyboardEvent) => {
      if (postulando) return;
      const el = e.target as HTMLElement;
      if (el.closest("input, textarea, select, [contenteditable]")) return;
      if ((e.key === "z" || e.key === "Z") && !e.altKey) {
        e.preventDefault();
        deshacer();
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "ArrowRight") { e.preventDefault(); accionar("interes", "teclado"); }
      else if (e.key === "ArrowLeft") { e.preventDefault(); accionar("no", "teclado"); }
      else if (e.key === "ArrowUp") { e.preventDefault(); accionar("guardar", "teclado"); }
      else if (e.key === "Enter" && actual && (el === document.body || el.closest("[data-pila]"))) {
        e.preventDefault();
        router.push(actual.href);
      }
    };
    window.addEventListener("keydown", alTeclear);
    return () => window.removeEventListener("keydown", alTeclear);
  });

  // El aviso de deshacer dura lo mismo que la espera.
  useEffect(() => {
    if (!aviso) return;
    const t = setTimeout(() => setAviso(null), ESPERA_MS);
    return () => clearTimeout(t);
  }, [aviso]);

  const ultimo = historial.at(-1);
  const puedeDeshacer = !!ultimo && !(ultimo.estado === "guardada" && ultimo.tarjeta.tipo !== "persona" && ultimo.accion === "interes");

  return (
    <div className="mx-auto flex max-w-md flex-col">
      <div className="mb-3 flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Descubrir</h1>
          <p className="hidden text-sm text-gris sm:block">Ordenado por afinidad contigo</p>
        </div>
        <button
          onClick={deshacer}
          disabled={!puedeDeshacer}
          className={`${estiloBotonSecundario} disabled:pointer-events-none disabled:opacity-40`}
          aria-keyshortcuts="Z"
        >
          <IconoDeshacer tam={16} /> Deshacer
        </button>
      </div>

      <div role="group" aria-label="Filtrar por tipo" className="-mx-4 mb-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none]">
        {FILTROS.map((f) => {
          const Icono = f.tipos[0] ? VISUAL_TIPO[f.tipos[0]].Icono : null;
          const activo = filtro === f.valor;
          return (
            <button
              key={f.valor}
              aria-pressed={activo}
              onClick={() => setFiltro(f.valor)}
              className={`presionable flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-[13px] font-medium transition-colors duration-150 ${
                activo ? "border-tinta bg-tinta text-white" : "border-linea bg-white text-tinta hover:border-morado"
              }`}
            >
              {Icono && <span style={{ color: activo ? "#fff" : VISUAL_TIPO[f.tipos[0]].color }}><Icono tam={15} /></span>}
              {f.etiqueta}
              {ocultasLocal && <span className={`font-mono text-[11px] ${activo ? "text-white/70" : "text-gris"}`}>{restantesPorFiltro[f.valor]}</span>}
            </button>
          );
        })}
      </div>

      <div
        data-pila
        role="region"
        aria-label={actual ? `Tarjeta 1 de ${visibles.length}` : "Pila de tarjetas"}
        className="relative h-[min(540px,calc(100dvh-400px))] min-h-[380px] lg:h-[540px]"
      >
        {ocultasLocal === null ? (
          <EsqueletoTarjeta />
        ) : actual ? (
          <>
            {visibles[2] && <div aria-hidden="true" className="absolute inset-0 translate-y-5 scale-[0.92] rounded-[22px] border border-linea bg-white opacity-60" />}
            {visibles[1] && (
              <div aria-hidden="true" className="absolute inset-0 translate-y-2.5 scale-[0.96] rounded-[22px] border border-linea bg-white shadow-[0_8px_20px_-12px_rgba(34,29,82,.25)]" />
            )}
            <TarjetaArrastrable
              key={actual.clave}
              ref={control}
              tarjeta={actual}
              reducido={reducido}
              regresaDe={regreso?.clave === actual.clave ? regreso.accion : undefined}
              alSalir={(accion) => registrar(actual, accion)}
            />
          </>
        ) : tarjetas.length === 0 ? (
          <EstadoVacio
            titulo="Aún no hay sugerencias para ti"
            texto="Completa tus intereses, habilidades y horarios para que podamos encontrar coincidencias."
            accion={<Link href="/perfil" className={estiloBoton}>Completar mi perfil</Link>}
          />
        ) : restantesPorFiltro.todo === 0 ? (
          <EstadoVacio
            titulo="Revisaste todo por hoy"
            texto="Vuelve más tarde o mira todas las oportunidades en Explorar."
            accion={<Link href="/explorar" className={estiloBoton}>Ver en Explorar</Link>}
          />
        ) : (
          <EstadoVacio
            titulo={`No quedan ${FILTROS.find((f) => f.valor === filtro)!.etiqueta.toLowerCase()} por revisar`}
            texto="Prueba con otro tipo o vuelve a ver todo."
            accion={<button onClick={() => setFiltro("todo")} className={estiloBoton}>Ver todo</button>}
          />
        )}
      </div>

      <div className="mt-4 flex items-center justify-center gap-5" aria-label="Acciones">
        <BotonAccion etiqueta="Ahora no" atajo="←" onClick={() => accionar("no", "boton")} deshabilitado={!actual} tam="md">
          <span className="text-peligro"><IconoX tam={26} /></span>
        </BotonAccion>
        <BotonAccion etiqueta="Guardar" atajo="↑" onClick={() => accionar("guardar", "boton")} deshabilitado={!actual} tam="sm">
          <span className="text-morado"><IconoGuardar tam={20} /></span>
        </BotonAccion>
        <BotonAccion etiqueta="Me interesa" atajo="→" onClick={() => accionar("interes", "boton")} deshabilitado={!actual} tam="lg">
          <IconoCheck tam={30} />
        </BotonAccion>
      </div>
      <p className="mt-3 hidden text-center text-xs text-gris sm:block">
        Atajos: <kbd className="font-mono">←</kbd> ahora no · <kbd className="font-mono">↑</kbd> guardar · <kbd className="font-mono">→</kbd> me interesa ·{" "}
        <kbd className="font-mono">Enter</kbd> detalle · <kbd className="font-mono">Z</kbd> deshacer
      </p>

      <p className="sr-only" aria-live="polite">{anuncio}</p>

      {postulando && (
        <HojaPostulacion tarjeta={postulando} postulante={postulante} alEnviar={postulacionEnviada} alCancelar={cancelarPostulacion} />
      )}

      {aviso && (
        <div
          key={aviso.id}
          role="status"
          className="aparecer fixed inset-x-4 bottom-6 z-40 mx-auto flex max-w-md items-center justify-between gap-4 rounded-2xl bg-tinta px-4 py-3 text-sm text-white shadow-[0_12px_30px_-8px_rgba(0,0,0,.45)] lg:bottom-8 lg:left-60"
        >
          <span className="line-clamp-2">{aviso.texto}</span>
          {aviso.deshacer && (
            <button onClick={deshacer} className="presionable shrink-0 font-semibold text-amarillo hover:underline">
              Deshacer
            </button>
          )}
        </div>
      )}
    </div>
  );
}

/** Hoja inferior (móvil) o diálogo centrado (escritorio) con el formulario de postulación. */
function HojaPostulacion({
  tarjeta,
  postulante,
  alEnviar,
  alCancelar,
}: {
  tarjeta: Tarjeta;
  postulante: DatosPostulante;
  alEnviar: () => void;
  alCancelar: () => void;
}) {
  const dialogo = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = dialogo.current;
    if (d && !d.open) d.showModal();
  }, []);
  return (
    <dialog
      ref={dialogo}
      aria-labelledby="titulo-postulacion"
      onCancel={(e) => { e.preventDefault(); alCancelar(); }}
      onClick={(e) => e.target === dialogo.current && alCancelar()}
      className="subir fixed inset-x-0 bottom-0 top-auto m-0 max-h-[92dvh] w-full max-w-none overflow-y-auto rounded-t-3xl bg-white p-0 text-tinta shadow-[0_-12px_40px_-12px_rgba(34,29,82,.4)] backdrop:bg-tinta/40 sm:inset-0 sm:m-auto sm:max-h-[88dvh] sm:max-w-lg sm:rounded-3xl"
    >
      <div className="p-5 sm:p-6">
        <div aria-hidden="true" className="mx-auto mb-4 h-1 w-10 rounded-full bg-linea sm:hidden" />
        <p className="text-xs font-semibold uppercase tracking-wider text-gris">Postularte a</p>
        <h2 id="titulo-postulacion" className="mt-1 text-lg font-bold leading-snug">{tarjeta.titulo}</h2>
        <p className="mb-4 text-sm text-gris">
          {tarjeta.meta} · <Link href={tarjeta.href} className="font-medium text-morado underline">Ver todos los detalles</Link>
        </p>
        <FormularioPostulacion
          oportunidadId={tarjeta.oportunidadId}
          pideHojaVida={tarjeta.pideHojaVida ?? false}
          inicial={postulante}
          alEnviar={alEnviar}
          alCancelar={alCancelar}
        />
      </div>
    </dialog>
  );
}

function BotonAccion({
  etiqueta,
  atajo,
  onClick,
  deshabilitado,
  tam,
  children,
}: {
  etiqueta: string;
  atajo: string;
  onClick: () => void;
  deshabilitado: boolean;
  tam: "sm" | "md" | "lg";
  children: React.ReactNode;
}) {
  const tamaño = { sm: "size-12", md: "size-[60px]", lg: "size-[70px]" }[tam];
  const estilo = tam === "lg" ? "bg-morado text-white hover:bg-morado-oscuro" : "border border-linea bg-white hover:border-morado";
  return (
    <div className="flex flex-col items-center gap-1.5">
      <button
        onClick={onClick}
        disabled={deshabilitado}
        aria-label={`${etiqueta} (tecla ${atajo})`}
        className={`presionable grid ${tamaño} place-items-center rounded-full shadow-[0_6px_16px_-6px_rgba(34,29,82,.35)] transition-colors duration-150 disabled:opacity-40 ${estilo}`}
      >
        {children}
      </button>
      <span className="text-xs font-medium text-gris">{etiqueta}</span>
    </div>
  );
}

export function EsqueletoTarjeta() {
  return (
    <div aria-busy="true" aria-label="Cargando tarjetas" className="absolute inset-0 flex flex-col overflow-hidden rounded-[22px] border border-linea bg-white">
      <div className="esqueleto h-[92px] rounded-none sm:h-[112px]" />
      <div className="flex flex-1 flex-col gap-3 p-5">
        <div className="esqueleto h-6 w-4/5" />
        <div className="esqueleto h-6 w-3/5" />
        <div className="esqueleto h-4 w-2/5" />
        <div className="esqueleto h-24 w-full rounded-xl" />
        <div className="flex gap-2"><div className="esqueleto h-6 w-16" /><div className="esqueleto h-6 w-24" /><div className="esqueleto h-6 w-20" /></div>
      </div>
    </div>
  );
}

