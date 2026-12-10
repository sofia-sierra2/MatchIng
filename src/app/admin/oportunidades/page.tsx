import Link from "next/link";
import { crearClienteServidor } from "@/lib/supabase/server";
import { formatearFecha, hoy, listarOportunidades } from "@/lib/datos";
import { Seccion, estiloBotonSecundario } from "@/components/ui";
import { DistintivoTipo } from "@/components/tipos";
import { moderarOportunidad } from "../acciones";

export default async function ConvocatoriasAdmin({ searchParams }: { searchParams: Promise<{ estado?: string }> }) {
  const { estado } = await searchParams;
  const db = await crearClienteServidor();
  const [oportunidades, { data: resumen }] = await Promise.all([listarOportunidades(db), db.rpc("resumen_administracion")]);
  const porOportunidad = ((resumen ?? {}) as { postulaciones_por_oportunidad?: Record<string, number> }).postulaciones_por_oportunidad ?? {};
  const vigente = (o: (typeof oportunidades)[number]) => o.estado === "abierta" && (!o.fechaCierre || o.fechaCierre >= hoy());
  const lista = oportunidades.filter((o) => (estado === "cerrada" ? !vigente(o) : estado === "abierta" ? vigente(o) : true));

  return (
    <Seccion titulo={`Convocatorias (${lista.length})`}>
      <nav aria-label="Filtrar" className="mb-4 flex flex-wrap gap-2 text-sm">
        {[["", "Todas"], ["abierta", "Abiertas"], ["cerrada", "Cerradas o vencidas"]].map(([v, t]) => (
          <Link
            key={v}
            href={v ? `/admin/oportunidades?estado=${v}` : "/admin/oportunidades"}
            aria-current={(estado ?? "") === v ? "page" : undefined}
            className={`rounded-lg border px-3 py-1 ${(estado ?? "") === v ? "border-tinta bg-tinta text-white" : "border-linea text-gris hover:text-tinta"}`}
          >
            {t}
          </Link>
        ))}
      </nav>
      <ul className="divide-y divide-linea">
        {lista.map((o) => (
          <li key={o.id} className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
            <div className="min-w-0 flex-1">
              <DistintivoTipo tipo={o.tipo} />
              <Link href={`/oportunidades/${o.id}`} className="mt-0.5 block font-medium hover:text-morado">{o.titulo}</Link>
              <p className="text-xs text-gris">
                {o.creadorNombre ?? "Perfil oculto"} · cierra {formatearFecha(o.fechaCierre)} ·{" "}
                <span className="font-mono">{porOportunidad[o.id] ?? 0}</span> postulaciones
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span className={`rounded-md px-2 py-0.5 text-xs ${vigente(o) ? "bg-[#e7f5ee] text-exito" : "bg-linea text-gris"}`}>
                {vigente(o) ? "Abierta" : o.estado === "cerrada" ? "Cerrada" : "Vencida"}
              </span>
              <form action={moderarOportunidad.bind(null, o.id, o.estado === "abierta" ? "cerrada" : "abierta")}>
                <button className={estiloBotonSecundario}>{o.estado === "abierta" ? "Cerrar" : "Reabrir"}</button>
              </form>
            </div>
          </li>
        ))}
      </ul>
      <p className="mt-4 text-xs text-gris">Cerrar una convocatoria deja de recibir postulaciones; quien la publicó sigue viendo las que ya tiene.</p>
    </Seccion>
  );
}
