import Link from "next/link";
import { crearClienteServidor } from "@/lib/supabase/server";
import { MODALIDADES, PROGRAMAS, TIPOS, listarEtiquetas, listarOportunidades } from "@/lib/datos";
import { EncabezadoPagina, EstadoVacio, TarjetaOportunidad, estiloBoton, estiloCampo } from "@/components/ui";
import { IconoBuscar, IconoFlecha, IconoMas } from "@/components/iconos";
import { VISUAL_TIPO } from "@/components/tipos";

type Filtros = { q?: string; tipo?: string; etiqueta?: string; programa?: string; modalidad?: string };

const normalizar = (s: string) => s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

export default async function Explorar({ searchParams }: { searchParams: Promise<Filtros> }) {
  const filtros = await searchParams;
  const db = await crearClienteServidor();
  const [oportunidades, etiquetas] = await Promise.all([listarOportunidades(db), listarEtiquetas(db)]);

  const q = filtros.q ? normalizar(filtros.q) : "";
  const resultado = oportunidades.filter(
    (op) =>
      (!q || normalizar(`${op.titulo} ${op.descripcion} ${op.intereses} ${op.habilidades}`).includes(q)) &&
      (!filtros.tipo || op.tipo === filtros.tipo) &&
      (!filtros.modalidad || op.modalidad === filtros.modalidad) &&
      (!filtros.programa || op.programaObjetivo === null || op.programaObjetivo === filtros.programa) &&
      (!filtros.etiqueta || [...op.intereses, ...op.habilidades].includes(filtros.etiqueta)),
  );
  const hayFiltros = Object.values(filtros).some(Boolean);
  const conTipo = (tipo?: string) => {
    const p = new URLSearchParams(Object.entries({ ...filtros, tipo }).filter(([, v]) => v) as [string, string][]);
    return `/explorar${p.size ? `?${p}` : ""}`;
  };

  return (
    <div>
      <EncabezadoPagina titulo="Explorar" descripcion="Todas las oportunidades publicadas, con búsqueda y filtros." />

      <nav aria-label="Tipo" className="-mx-4 mb-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none]">
        <Link href={conTipo(undefined)} aria-current={!filtros.tipo ? "page" : undefined}
          className={`presionable shrink-0 rounded-full border px-3 py-1.5 text-[13px] font-medium ${!filtros.tipo ? "border-tinta bg-tinta text-white" : "border-linea bg-white"}`}>
          Todo
        </Link>
        {(Object.keys(TIPOS) as (keyof typeof TIPOS)[]).map((t) => {
          const { Icono, color, plural } = VISUAL_TIPO[t];
          const activo = filtros.tipo === t;
          return (
            <Link key={t} href={conTipo(t)} aria-current={activo ? "page" : undefined}
              className={`presionable flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-[13px] font-medium ${activo ? "border-tinta bg-tinta text-white" : "border-linea bg-white"}`}>
              <span style={{ color: activo ? "#fff" : color }}><Icono tam={15} /></span>{plural}
            </Link>
          );
        })}
      </nav>

      <form className="mb-6 grid gap-3 rounded-2xl border border-linea bg-white p-4 shadow-[0_1px_2px_rgba(20,33,61,.05)] md:grid-cols-4">
        {filtros.tipo && <input type="hidden" name="tipo" value={filtros.tipo} />}
        <label className="relative md:col-span-4">
          <span className="sr-only">Buscar</span>
          <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-gris"><IconoBuscar tam={18} /></span>
          <input name="q" defaultValue={filtros.q} placeholder="Buscar por palabra clave" className={`${estiloCampo} pl-10`} />
        </label>
        <label>
          <span className="sr-only">Etiqueta</span>
          <select name="etiqueta" defaultValue={filtros.etiqueta ?? ""} className={estiloCampo}>
            <option value="">Todas las etiquetas</option>
            {etiquetas.map((e) => <option key={e.id}>{e.nombre}</option>)}
          </select>
        </label>
        <label>
          <span className="sr-only">Programa</span>
          <select name="programa" defaultValue={filtros.programa ?? ""} className={estiloCampo}>
            <option value="">Todos los programas</option>
            {PROGRAMAS.map((p) => <option key={p}>{p}</option>)}
          </select>
        </label>
        <label>
          <span className="sr-only">Modalidad</span>
          <select name="modalidad" defaultValue={filtros.modalidad ?? ""} className={estiloCampo}>
            <option value="">Cualquier modalidad</option>
            {Object.entries(MODALIDADES).map(([v, t]) => <option key={v} value={v}>{t}</option>)}
          </select>
        </label>
        <div className="flex items-center gap-3">
          <button className={`${estiloBoton} flex-1`}>Filtrar</button>
          {hayFiltros && <Link href="/explorar" className="text-sm text-gris hover:text-tinta hover:underline">Limpiar</Link>}
        </div>
      </form>

      <Link
        href="/proponer?tipo=tema"
        className="presionable group mb-6 flex items-center gap-4 rounded-2xl border border-amarillo bg-amarillo-50 p-4 transition-colors duration-150 hover:bg-[#fdefc2]"
      >
        <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-amarillo text-tinta"><IconoMas tam={22} /></span>
        <span className="min-w-0 flex-1">
          <span className="block font-semibold">¿Te interesa un tema que todavía no tiene semillero?</span>
          <span className="block text-sm text-tinta/80">Cuéntale a la Facultad qué te gustaría que existiera, o propón una idea de proyecto.</span>
        </span>
        <span aria-hidden="true" className="text-tinta transition-transform duration-150 group-hover:translate-x-0.5"><IconoFlecha tam={18} /></span>
      </Link>

      <p className="mb-3 text-sm text-gris" aria-live="polite">{resultado.length} oportunidades</p>
      {resultado.length === 0 ? (
        <EstadoVacio titulo="Ninguna oportunidad con estos filtros" texto="Prueba con menos filtros o con otra palabra."
          accion={<Link href="/explorar" className={estiloBoton}>Ver todas</Link>} />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {resultado.map((op) => <TarjetaOportunidad key={op.id} op={op} />)}
        </div>
      )}
    </div>
  );
}
