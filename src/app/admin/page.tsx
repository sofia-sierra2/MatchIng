import { notFound } from "next/navigation";
import { crearClienteServidor } from "@/lib/supabase/server";
import { TIPOS, formatearFecha, usuarioActual, type Tipo } from "@/lib/datos";
import { ESTADOS_PROPUESTA, TIPOS_PROPUESTA, type TipoPropuesta } from "@/lib/propuestas";
import { EncabezadoPagina, Seccion, estiloBotonSecundario, estiloCampo } from "@/components/ui";
import { cambiarEstadoPropuesta, revocarPublicador } from "./acciones";
import { FormularioAutorizar } from "./formulario";

type FilaPublicador = { perfil_id: string; tipos: Tipo[]; organizacion: string; autorizado_en: string; perfil: { nombre: string } | null };
type FilaPropuesta = {
  id: string; tipo: TipoPropuesta; titulo: string; mensaje: string; estado: keyof typeof ESTADOS_PROPUESTA; creada: string;
  autor: { nombre: string; programa: string; semestre: number } | null;
};

export default async function Admin() {
  const db = await crearClienteServidor();
  const user = await usuarioActual(db);
  const { data: soyAdmin } = await db.from("administrador").select("perfil_id").eq("perfil_id", user.id).maybeSingle();
  if (!soyAdmin) notFound();

  const [{ data: pubs }, { data: props }] = await Promise.all([
    db.from("publicador").select("perfil_id, tipos, organizacion, autorizado_en, perfil:perfil!publicador_perfil_id_fkey(nombre)").order("autorizado_en", { ascending: false }),
    db.from("propuesta").select("id, tipo, titulo, mensaje, estado, creada, autor:perfil(nombre, programa, semestre)").order("creada", { ascending: false }).limit(100),
  ]);
  const publicadores = (pubs ?? []) as unknown as FilaPublicador[];
  const propuestas = (props ?? []) as unknown as FilaPropuesta[];

  return (
    <div className="space-y-6">
      <EncabezadoPagina titulo="Administración" descripcion="Quién puede publicar y qué proponen los estudiantes. Solo lo ven el equipo de MatchIng y la Facultad." />

      <div className="grid gap-6 lg:grid-cols-5">
        <div className="space-y-6 lg:col-span-2">
          <Seccion titulo="Autorizar a alguien para publicar">
            <FormularioAutorizar />
          </Seccion>
          <Seccion titulo={`Publicadores (${publicadores.length})`}>
            {publicadores.length === 0 && <p className="text-sm text-gris">Nadie tiene autorización todavía.</p>}
            <ul className="divide-y divide-linea">
              {publicadores.map((p) => (
                <li key={p.perfil_id} className="flex items-start justify-between gap-3 py-3 first:pt-0 last:pb-0">
                  <div className="min-w-0 text-sm">
                    <p className="font-medium">{p.perfil?.nombre ?? "Perfil oculto"}</p>
                    <p className="text-xs text-gris">{p.organizacion} · desde {formatearFecha(p.autorizado_en.slice(0, 10))}</p>
                    <p className="mt-1 text-xs">{p.tipos.map((t) => TIPOS[t]).join(", ")}</p>
                  </div>
                  <form action={revocarPublicador.bind(null, p.perfil_id)}>
                    <button className={`${estiloBotonSecundario} text-peligro`}>Revocar</button>
                  </form>
                </li>
              ))}
            </ul>
          </Seccion>
        </div>

        <div className="lg:col-span-3">
          <Seccion titulo={`Propuestas de estudiantes (${propuestas.length})`}>
            {propuestas.length === 0 && <p className="text-sm text-gris">Aún no llegan propuestas.</p>}
            <ul className="space-y-4">
              {propuestas.map((p) => (
                <li key={p.id} className="rounded-xl border border-linea p-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold uppercase tracking-wider text-gris">{TIPOS_PROPUESTA[p.tipo].etiqueta}</p>
                      <p className="font-semibold">{p.titulo}</p>
                      <p className="text-xs text-gris">
                        {p.autor ? `${p.autor.nombre} · ${p.autor.programa} · ${p.autor.semestre}.º` : "Cuenta eliminada"} · {formatearFecha(p.creada.slice(0, 10))}
                      </p>
                    </div>
                    <form action={cambiarEstadoPropuesta.bind(null, p.id)} className="flex gap-2">
                      <label>
                        <span className="sr-only">Estado</span>
                        <select name="estado" defaultValue={p.estado} className={`${estiloCampo} py-1.5 text-sm`}>
                          {Object.entries(ESTADOS_PROPUESTA).map(([v, t]) => <option key={v} value={v}>{t}</option>)}
                        </select>
                      </label>
                      <button className={estiloBotonSecundario}>Guardar</button>
                    </form>
                  </div>
                  <p className="mt-2 whitespace-pre-line text-sm text-tinta/90">{p.mensaje}</p>
                </li>
              ))}
            </ul>
          </Seccion>
        </div>
      </div>
    </div>
  );
}
