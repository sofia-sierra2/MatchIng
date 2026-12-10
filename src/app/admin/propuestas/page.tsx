import Link from "next/link";
import { crearClienteServidor } from "@/lib/supabase/server";
import { formatearFecha } from "@/lib/datos";
import { ESTADOS_PROPUESTA, TIPOS_PROPUESTA, type TipoPropuesta } from "@/lib/propuestas";
import { Seccion, estiloBotonSecundario, estiloCampo } from "@/components/ui";
import { cambiarEstadoPropuesta } from "../acciones";

type Estado = keyof typeof ESTADOS_PROPUESTA;
type FilaPropuesta = {
  id: string; tipo: TipoPropuesta; titulo: string; mensaje: string; estado: Estado; creada: string;
  autor: { nombre: string; programa: string; semestre: number } | null;
};

export default async function Propuestas({ searchParams }: { searchParams: Promise<{ estado?: string }> }) {
  const { estado: e } = await searchParams;
  const filtro = e && e in ESTADOS_PROPUESTA ? (e as Estado) : null;
  const db = await crearClienteServidor();
  let q = db.from("propuesta").select("id, tipo, titulo, mensaje, estado, creada, autor:perfil(nombre, programa, semestre)").order("creada", { ascending: false }).limit(100);
  if (filtro) q = q.eq("estado", filtro);
  const { data } = await q;
  const propuestas = (data ?? []) as unknown as FilaPropuesta[];

  return (
    <Seccion titulo={`Propuestas de estudiantes (${propuestas.length})`}>
      <nav aria-label="Filtrar por estado" className="mb-4 flex flex-wrap gap-2 text-sm">
        {[["", "Todas"], ...Object.entries(ESTADOS_PROPUESTA)].map(([v, t]) => (
          <Link
            key={v}
            href={v ? `/admin/propuestas?estado=${v}` : "/admin/propuestas"}
            aria-current={(filtro ?? "") === v ? "page" : undefined}
            className={`rounded-lg border px-3 py-1 ${(filtro ?? "") === v ? "border-tinta bg-tinta text-white" : "border-linea text-gris hover:text-tinta"}`}
          >
            {t}
          </Link>
        ))}
      </nav>
      {propuestas.length === 0 && <p className="text-sm text-gris">No hay propuestas en este estado.</p>}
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
            {p.tipo === "publicar" && p.estado === "nueva" && (
              <Link href="/admin/permisos" className="mt-2 inline-block text-sm font-medium text-morado hover:underline">Revisar en Permisos →</Link>
            )}
          </li>
        ))}
      </ul>
    </Seccion>
  );
}
