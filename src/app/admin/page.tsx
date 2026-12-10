import Link from "next/link";
import { crearClienteServidor } from "@/lib/supabase/server";
import { TIPOS, type Tipo } from "@/lib/datos";
import { actividadReciente, formatearMomento, textoEventoPermiso, textoEventoSolicitud } from "@/lib/historial";
import { Seccion, estiloBotonSecundario } from "@/components/ui";
import { IconoFlecha } from "@/components/iconos";

type Resumen = {
  perfiles: number;
  publicadores: number;
  oportunidades_abiertas: number;
  oportunidades_cerradas: number;
  postulaciones: Partial<Record<"pendiente" | "aceptada" | "rechazada" | "cancelada", number>>;
  propuestas_nuevas: number;
  por_tipo: Partial<Record<Tipo, number>>;
};

function Cifra({ valor, etiqueta, href }: { valor: number; etiqueta: string; href?: string }) {
  const contenido = (
    <>
      <span className="block font-mono text-3xl font-semibold tracking-tight text-tinta">{valor}</span>
      <span className="mt-1 block text-sm text-gris">{etiqueta}</span>
    </>
  );
  const clase = "block rounded-2xl border border-linea bg-white p-4";
  return href ? <Link href={href} className={`presionable ${clase} hover:border-morado/40`}>{contenido}</Link> : <div className={clase}>{contenido}</div>;
}

export default async function ResumenAdmin() {
  const db = await crearClienteServidor();
  const [{ data, error }, actividad, { count: pedidos }] = await Promise.all([
    db.rpc("resumen_administracion"),
    actividadReciente(db, 6),
    db.from("propuesta").select("id", { count: "exact", head: true }).eq("tipo", "publicar").eq("estado", "nueva"),
  ]);
  if (error || !data) throw new Error("No se pudo cargar el resumen.");
  const r = data as Resumen;
  const post = r.postulaciones;
  const totalPost = (post.pendiente ?? 0) + (post.aceptada ?? 0) + (post.rechazada ?? 0) + (post.cancelada ?? 0);

  return (
    <div className="space-y-6">
      {(pedidos ?? 0) > 0 && (
        <Link href="/admin/permisos" className="presionable flex items-center justify-between gap-3 rounded-2xl border border-amarillo bg-amarillo-50 px-4 py-3 text-sm">
          <span><strong className="font-mono">{pedidos}</strong> {pedidos === 1 ? "estudiante pide" : "estudiantes piden"} permiso para publicar</span>
          <IconoFlecha tam={16} />
        </Link>
      )}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <Cifra valor={r.perfiles} etiqueta="Perfiles" />
        <Cifra valor={r.publicadores} etiqueta="Con permiso para publicar" href="/admin/permisos" />
        <Cifra valor={r.oportunidades_abiertas} etiqueta="Convocatorias abiertas" href="/admin/oportunidades" />
        <Cifra valor={r.oportunidades_cerradas} etiqueta="Cerradas o vencidas" href="/admin/oportunidades?estado=cerrada" />
        <Cifra valor={totalPost} etiqueta="Postulaciones" />
        <Cifra valor={r.propuestas_nuevas} etiqueta="Propuestas sin leer" href="/admin/propuestas" />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Seccion titulo="Postulaciones por estado">
          <ul className="space-y-3 text-sm">
            {(["pendiente", "aceptada", "rechazada", "cancelada"] as const).map((e) => {
              const n = post[e] ?? 0;
              return (
                <li key={e}>
                  <div className="flex justify-between"><span className="capitalize">{e}s</span><span className="font-mono">{n}</span></div>
                  <div className="mt-1 h-2 overflow-hidden rounded-full bg-morado-50">
                    <div className="h-full rounded-full bg-morado" style={{ width: `${totalPost ? (n / totalPost) * 100 : 0}%` }} />
                  </div>
                </li>
              );
            })}
          </ul>
          <p className="mt-4 text-xs text-gris">Solo cifras: la administración no ve los datos de contacto de las postulaciones.</p>
        </Seccion>

        <Seccion titulo="Convocatorias por tipo">
          <ul className="divide-y divide-linea text-sm">
            {(Object.keys(TIPOS) as Tipo[]).map((t) => (
              <li key={t} className="flex justify-between py-2 first:pt-0 last:pb-0">
                <span>{TIPOS[t]}</span><span className="font-mono">{r.por_tipo[t] ?? 0}</span>
              </li>
            ))}
          </ul>
        </Seccion>
      </div>

      <Seccion titulo="Últimos cambios" accion={<Link href="/admin/actividad" className={estiloBotonSecundario}>Ver todo</Link>}>
        {actividad.length === 0 && <p className="text-sm text-gris">Todavía no hay cambios registrados.</p>}
        <ul className="space-y-2.5 text-sm">
          {actividad.map((a) => (
            <li key={a.clave} className="flex flex-wrap justify-between gap-x-3">
              <span>
                {a.clase === "permiso"
                  ? <><strong className="font-medium">{a.evento.persona ?? "Perfil oculto"}</strong>: {textoEventoPermiso(a.evento)}</>
                  : <>{textoEventoSolicitud(a.evento)} · <span className="text-gris">{a.evento.oportunidad}</span></>}
              </span>
              <span className="text-xs text-gris">{formatearMomento(a.fecha)}</span>
            </li>
          ))}
        </ul>
      </Seccion>
    </div>
  );
}
