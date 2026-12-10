import { crearClienteServidor } from "@/lib/supabase/server";
import { TIPOS, formatearFecha, type Tipo } from "@/lib/datos";
import { historialDePermisos, formatearMomento, textoEventoPermiso } from "@/lib/historial";
import { Seccion, estiloBoton, estiloBotonSecundario, estiloCampo } from "@/components/ui";
import { aprobarSolicitudPermiso, cambiarEstadoPropuesta, revocarPublicador } from "../acciones";
import { FormularioAutorizar, SelectorTipos } from "../formulario";

type FilaPublicador = { perfil_id: string; tipos: Tipo[]; organizacion: string; autorizado_en: string; perfil: { nombre: string; programa: string } | null };
type FilaPedido = { id: string; titulo: string; mensaje: string; creada: string; autor_id: string | null; autor: { nombre: string; programa: string; semestre: number } | null };

export default async function Permisos() {
  const db = await crearClienteServidor();
  const [{ data: pubs }, { data: peds }, historial] = await Promise.all([
    db.from("publicador").select("perfil_id, tipos, organizacion, autorizado_en, perfil:perfil!publicador_perfil_id_fkey(nombre, programa)").order("autorizado_en", { ascending: false }),
    db.from("propuesta").select("id, titulo, mensaje, creada, autor_id:autor, autor:perfil(nombre, programa, semestre)").eq("tipo", "publicar").eq("estado", "nueva").order("creada"),
    historialDePermisos(db, undefined, 15),
  ]);
  const publicadores = (pubs ?? []) as unknown as FilaPublicador[];
  const pedidos = (peds ?? []) as unknown as FilaPedido[];

  return (
    <div className="grid gap-6 lg:grid-cols-5">
      <div className="space-y-6 lg:col-span-3">
        <Seccion titulo={`Solicitudes de permiso (${pedidos.length})`}>
          {pedidos.length === 0 && <p className="text-sm text-gris">Nadie está esperando permiso. Los estudiantes lo piden desde «Proponer → Quiero publicar».</p>}
          <ul className="space-y-4">
            {pedidos.map((p) => (
              <li key={p.id} className="rounded-xl border border-linea p-4">
                <p className="font-semibold">{p.autor?.nombre ?? "Cuenta eliminada"}</p>
                {p.autor && <p className="text-xs text-gris">{p.autor.programa} · {p.autor.semestre}.º semestre · {formatearFecha(p.creada.slice(0, 10))}</p>}
                <p className="mt-2 text-sm font-medium">{p.titulo}</p>
                <p className="mt-1 whitespace-pre-line text-sm text-tinta/90">{p.mensaje}</p>
                {p.autor_id && (
                  <form action={aprobarSolicitudPermiso.bind(null, p.id, p.autor_id)} className="mt-3 space-y-3 rounded-xl bg-morado-50/60 p-3">
                    <label className="block space-y-1">
                      <span className="text-sm font-medium">Publicará como</span>
                      <input name="organizacion" required minLength={2} maxLength={120} defaultValue={p.titulo.slice(0, 120)} className={estiloCampo} />
                    </label>
                    <fieldset>
                      <legend className="mb-1.5 text-sm font-medium">Tipos que puede publicar</legend>
                      <SelectorTipos />
                    </fieldset>
                    <div className="flex flex-wrap gap-2">
                      <button className={estiloBoton}>Aprobar y dar permiso</button>
                    </div>
                  </form>
                )}
                <form action={cambiarEstadoPropuesta.bind(null, p.id)} className="mt-2">
                  <input type="hidden" name="estado" value="archivada" />
                  <button className={`${estiloBotonSecundario} text-peligro`}>Rechazar solicitud</button>
                </form>
              </li>
            ))}
          </ul>
        </Seccion>

        <Seccion titulo={`Con permiso para publicar (${publicadores.length})`}>
          {publicadores.length === 0 && <p className="text-sm text-gris">Nadie tiene permiso todavía.</p>}
          <ul className="divide-y divide-linea">
            {publicadores.map((p) => (
              <li key={p.perfil_id} className="flex items-start justify-between gap-3 py-3 first:pt-0 last:pb-0">
                <div className="min-w-0 text-sm">
                  <p className="font-medium">{p.perfil?.nombre ?? "Perfil oculto"}</p>
                  <p className="text-xs text-gris">{p.organizacion} · desde {formatearFecha(p.autorizado_en.slice(0, 10))}</p>
                  <p className="mt-1 text-xs">{p.tipos.map((t) => TIPOS[t]).join(", ")}</p>
                </div>
                <form action={revocarPublicador.bind(null, p.perfil_id)}>
                  <button className={`${estiloBotonSecundario} text-peligro`}>Quitar permiso</button>
                </form>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-xs text-gris">Quien pierde el permiso deja de ver «Crear», pero sigue gestionando las convocatorias que ya publicó.</p>
        </Seccion>
      </div>

      <div className="space-y-6 lg:col-span-2">
        <Seccion titulo="Dar permiso por correo">
          <FormularioAutorizar />
        </Seccion>
        <Seccion titulo="Historial de permisos">
          {historial.length === 0 && <p className="text-sm text-gris">Sin cambios todavía.</p>}
          <ul className="space-y-2.5 text-sm">
            {historial.map((e) => (
              <li key={e.id}>
                <p><strong className="font-medium">{e.persona ?? "Perfil oculto"}</strong>: {textoEventoPermiso(e)}</p>
                <p className="text-xs text-gris">{formatearMomento(e.fecha)}</p>
              </li>
            ))}
          </ul>
        </Seccion>
      </div>
    </div>
  );
}
