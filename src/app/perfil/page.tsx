import Link from "next/link";
import { crearClienteServidor } from "@/lib/supabase/server";
import { PROGRAMAS, TIPOS, listarEtiquetas, listarOportunidades, obtenerPerfil, usuarioActual } from "@/lib/datos";
import { ROLES, rolActual } from "@/lib/roles";
import { formatearMomento, historialDePermisos, textoEventoPermiso } from "@/lib/historial";
import { progresoPerfil } from "@/lib/progreso";
import { EstadoVacio, MarcaBorrador, Seccion, estiloBoton, estiloBotonSecundario, estiloCampo } from "@/components/ui";
import { SelectorEtiquetas, SelectorFranjas } from "@/components/selectores";
import { DistintivoTipo } from "@/components/tipos";
import { IconoCandado, IconoCheck, IconoEscudo, IconoFlecha } from "@/components/iconos";
import { AVISOS } from "@/contenido/avisos";
import { eliminarCuenta, guardarPerfil } from "./acciones";
import { Guardadas } from "./guardadas";

function iniciales(nombre: string) {
  return nombre.split(/\s+/).slice(0, 2).map((p) => p[0]?.toUpperCase()).join("");
}

export default async function MiPerfil() {
  const db = await crearClienteServidor();
  const user = await usuarioActual(db);
  const [perfil, etiquetas, oportunidades, contacto, consentimiento, rol, permisos] = await Promise.all([
    obtenerPerfil(db, user.id),
    listarEtiquetas(db),
    listarOportunidades(db),
    db.from("contacto").select("correo").eq("perfil_id", user.id).maybeSingle(),
    db.from("consentimiento").select("aviso_version, aceptado_en").eq("usuario_id", user.id).order("aceptado_en", { ascending: false }).limit(1).maybeSingle(),
    rolActual(db, user.id),
    historialDePermisos(db, user.id, 5),
  ]);
  if (!perfil) return <EstadoVacio titulo="Aún no tienes perfil" />;

  // La administración (Facultad) no busca convocatorias: su perfil solo muestra datos básicos.
  const esAdmin = rol.rol === "admin";
  const progreso = progresoPerfil(perfil);
  const misOportunidades = oportunidades.filter((o) => o.creador === user.id);

  return (
    <div className="grid gap-6 lg:grid-cols-5">
      <div className="space-y-6 lg:col-span-3">
        <header className="flex items-center gap-4">
          <span className="grid size-16 shrink-0 place-items-center rounded-2xl bg-morado font-mono text-xl font-semibold text-white">{iniciales(perfil.nombre)}</span>
          <div className="min-w-0">
            <h1 className="truncate text-2xl font-bold tracking-tight">{perfil.nombre}</h1>
            <p className="text-sm text-gris">{perfil.programa} · {perfil.semestre}.º semestre</p>
          </div>
        </header>

        {!esAdmin && <section aria-labelledby="progreso" className="rounded-2xl border border-linea bg-white p-5">
          <div className="flex items-baseline justify-between">
            <h2 id="progreso" className="font-semibold">Tu perfil está al <span className="font-mono">{progreso.porcentaje} %</span></h2>
            <span className="text-xs text-gris">{progreso.hechos} de {progreso.total} pasos</span>
          </div>
          <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-morado-50" role="progressbar" aria-valuenow={progreso.porcentaje} aria-valuemin={0} aria-valuemax={100} aria-labelledby="progreso">
            <div className="h-full rounded-full bg-amarillo transition-[width] duration-200" style={{ width: `${progreso.porcentaje}%` }} />
          </div>
          <ul className="mt-4 grid gap-1.5 text-sm sm:grid-cols-2">
            {progreso.pasos.map((p) => (
              <li key={p.nombre} className={`flex items-center gap-2 ${p.listo ? "text-gris" : "text-tinta"}`}>
                <span className={`grid size-5 shrink-0 place-items-center rounded-full ${p.listo ? "bg-exito text-white" : "border-2 border-linea"}`}>
                  {p.listo && <IconoCheck tam={12} />}
                </span>
                <span className={p.listo ? "line-through decoration-linea" : ""}>{p.nombre}</span>
              </li>
            ))}
          </ul>
        </section>}

        <form action={guardarPerfil} className="space-y-6">
          <Seccion titulo="Datos básicos">
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block space-y-1.5 sm:col-span-2">
                <span className="text-sm font-medium">Nombre</span>
                <input name="nombre" defaultValue={perfil.nombre} required minLength={2} maxLength={80} autoComplete="name" className={estiloCampo} />
              </label>
              <label className="block space-y-1.5">
                <span className="text-sm font-medium">Programa</span>
                <select name="programa" defaultValue={perfil.programa} className={estiloCampo}>
                  {PROGRAMAS.map((p) => <option key={p}>{p}</option>)}
                </select>
              </label>
              <label className="block space-y-1.5">
                <span className="text-sm font-medium">Semestre</span>
                <input name="semestre" type="number" min={1} max={12} defaultValue={perfil.semestre} required className={estiloCampo} />
              </label>
              <label className="block space-y-1.5 sm:col-span-2">
                <span className="text-sm font-medium">Presentación breve</span>
                <textarea name="presentacion" defaultValue={perfil.presentacion ?? ""} maxLength={500} rows={3} className={estiloCampo} />
              </label>
              <label className="block space-y-1.5 sm:col-span-2">
                <span className="text-sm font-medium">Visibilidad</span>
                <select name="visibilidad" defaultValue={perfil.visibilidad} className={estiloCampo}>
                  <option value="visible">Visible para estudiantes autenticados</option>
                  <option value="oculto">Oculto (no aparezco en sugerencias de personas)</option>
                </select>
              </label>
            </div>
            <p className="mt-4 flex items-center gap-1.5 text-xs text-gris">
              <IconoCandado tam={14} /> Tu correo ({contacto.data?.correo}) solo se comparte tras una conexión aceptada.
            </p>
          </Seccion>

          {!esAdmin && (
            <>
              <Seccion titulo="Intereses">
                <SelectorEtiquetas nombre="intereses" etiquetas={etiquetas} seleccionadas={perfil.intereses} />
              </Seccion>
              <Seccion titulo="Habilidades">
                <SelectorEtiquetas nombre="habilidades" etiquetas={etiquetas} seleccionadas={perfil.habilidades} />
              </Seccion>
              <Seccion titulo="Disponibilidad">
                <div className="overflow-x-auto"><SelectorFranjas nombre="franjas" seleccionadas={perfil.franjas} /></div>
              </Seccion>
            </>
          )}

          <div className="sticky bottom-4 z-10 flex justify-end lg:bottom-6">
            <button className={`${estiloBoton} w-full shadow-[0_10px_24px_-10px_rgba(83,74,183,.8)] sm:w-auto`}>Guardar cambios</button>
          </div>
        </form>
      </div>

      <div className="space-y-6 lg:col-span-2">
        <Seccion titulo="Tu rol">
          <span className={`inline-block rounded-md px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide ${esAdmin ? "bg-tinta text-white" : rol.rol === "publicador" ? "bg-amarillo text-tinta" : "bg-morado-50 text-morado-oscuro"}`}>
            {ROLES[rol.rol].nombre}
          </span>
          <p className="mt-2 text-sm text-gris">{ROLES[rol.rol].descripcion}</p>
          {rol.rol === "publicador" && (
            <p className="mt-2 text-sm">Publicas como <strong className="font-medium">{rol.organizacion}</strong>: {rol.tipos.map((t) => TIPOS[t]).join(", ")}.</p>
          )}
          {esAdmin && <p className="mt-2 text-sm">Cargo: <strong className="font-medium">{rol.cargo}</strong></p>}
          <ul className="mt-3 space-y-1.5 text-sm">
            {ROLES[rol.rol].puede.map((p) => (
              <li key={p} className="flex gap-2"><span className="mt-0.5 text-exito"><IconoCheck tam={14} /></span>{p}</li>
            ))}
          </ul>
          {permisos.length > 0 && (
            <div className="mt-4 border-t border-linea pt-3">
              <p className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-gris">Cambios en tu permiso</p>
              <ul className="space-y-1.5 text-xs">
                {permisos.map((e) => (
                  <li key={e.id}>{textoEventoPermiso(e)} <span className="text-gris">· {formatearMomento(e.fecha)}</span></li>
                ))}
              </ul>
            </div>
          )}
          {esAdmin && (
            <Link href="/admin" className={`${estiloBotonSecundario} mt-4`}>Ir al panel <IconoFlecha tam={14} /></Link>
          )}
        </Seccion>

        {!esAdmin && (
          <Seccion titulo="Guardadas">
            <Guardadas />
          </Seccion>
        )}

        {rol.tipos.length > 0 ? (
        <Seccion titulo="Mis publicaciones" accion={<Link href="/oportunidades/nueva" className={estiloBotonSecundario}>Crear</Link>}>
          {misOportunidades.length === 0 && <p className="text-sm text-gris">Aún no has publicado nada.</p>}
          <ul className="space-y-3">
            {misOportunidades.map((o) => (
              <li key={o.id}>
                <DistintivoTipo tipo={o.tipo} />
                <Link href={`/oportunidades/${o.id}`} className="mt-0.5 block text-sm font-medium hover:text-morado">{o.titulo}</Link>
                <span className="text-xs text-gris">{o.estado === "abierta" ? "Abierta" : "Cerrada"}</span>
              </li>
            ))}
          </ul>
        </Seccion>
        ) : (
          <Seccion titulo="Publicar">
            <p className="text-sm text-gris">Publicar es solo para semilleros, proyectos y grupos con permiso de la administración. Si lideras uno, pídelo y te respondemos aquí.</p>
            <Link href="/proponer?tipo=publicar" className={`${estiloBotonSecundario} mt-3`}>Pedir autorización</Link>
          </Seccion>
        )}

        <section className="rounded-2xl border border-linea bg-white p-5">
          <div className="mb-3 flex items-center gap-2">
            <span className="text-morado"><IconoEscudo /></span>
            <h2 className="font-semibold">{AVISOS.comoUsamosTusDatos.titulo}</h2>
          </div>
          <MarcaBorrador />
          <ul className="mt-3 space-y-2 text-sm text-tinta">
            {AVISOS.comoUsamosTusDatos.puntos.map((p) => <li key={p} className="flex gap-2"><span aria-hidden="true" className="mt-[7px] size-1.5 shrink-0 rounded-full bg-morado" />{p}</li>)}
          </ul>
          <p className="mt-3 text-xs text-gris">
            {consentimiento.data
              ? `Aceptaste el aviso versión ${consentimiento.data.aviso_version} el ${new Date(consentimiento.data.aceptado_en).toLocaleDateString("es-CO")}.`
              : "No hay registro de consentimiento."}{" "}
            <Link href="/aviso" className="font-medium text-morado underline">Ver aviso completo</Link>
          </p>
        </section>

        <section id="tus-datos" className="rounded-2xl border border-linea bg-white p-5">
          <h2 className="mb-3 font-semibold">Tus datos</h2>
          <ul className="divide-y divide-linea text-sm">
            <li>
              <Link href="/mis-datos" className="flex items-center justify-between py-3 font-medium hover:text-morado">
                Ver mis datos <IconoFlecha tam={16} />
              </Link>
            </li>
            <li className="flex items-center justify-between gap-3 py-3">
              <span className="font-medium">{AVISOS.canalReclamos.titulo}</span>
              <span className="text-gris">{AVISOS.canalReclamos.valor}</span>
            </li>
            <li className="pt-3">
              <details className="group">
                <summary className="flex cursor-pointer list-none items-center justify-between font-medium text-peligro">
                  {AVISOS.eliminarCuenta.titulo}
                  <span aria-hidden="true" className="transition-transform duration-200 group-open:rotate-90"><IconoFlecha tam={16} /></span>
                </summary>
                <form action={eliminarCuenta} className="mt-3 space-y-2 rounded-xl border border-[#f3c7c2] bg-[#fef6f5] p-3">
                  <p className="text-xs text-peligro">{AVISOS.eliminarCuenta.descripcion}</p>
                  <label className="block space-y-1">
                    <span className="text-xs text-tinta">Escribe {AVISOS.eliminarCuenta.confirmacion} para confirmar</span>
                    <input name="confirmar_eliminar" required pattern={AVISOS.eliminarCuenta.confirmacion} autoComplete="off" className={estiloCampo} />
                  </label>
                  <button className="presionable rounded-xl bg-peligro px-3.5 py-2 text-sm font-semibold text-white hover:bg-[#931c13]">
                    Eliminar mi cuenta
                  </button>
                </form>
              </details>
            </li>
          </ul>
        </section>
      </div>
    </div>
  );
}
