import Link from "next/link";
import { notFound } from "next/navigation";
import { crearClienteServidor } from "@/lib/supabase/server";
import {
  DIAS,
  FRANJAS,
  MODALIDADES,
  formatearFecha,
  hoy,
  listarPerfiles,
  obtenerOportunidad,
  obtenerPerfil,
  usuarioActual,
} from "@/lib/datos";
import { calcularMatch, sugerirPersonas } from "@/lib/match";
import { Chips, Puntaje, Razones, Seccion, estiloBoton, estiloBotonSecundario } from "@/components/ui";
import { VISUAL_TIPO } from "@/components/tipos";
import { IconoAtras, IconoFlecha, TrazoCircuito } from "@/components/iconos";
import { EstadoSolicitud, type EstadoSol } from "@/components/estado-solicitud";
import { formatearBloque } from "@/lib/horario";
import { FormularioPostulacion } from "@/components/postulacion";
import { cambiarEstadoOportunidad, responderSolicitud } from "../acciones";
import { moderarOportunidad } from "@/app/admin/acciones";
import { LineaTiempo } from "@/components/historial";
import { DesgloseAfinidad } from "@/components/ui";
import { historialDeSolicitudes } from "@/lib/historial";
import { rolActual } from "@/lib/roles";

type SolicitudFila = {
  id: string;
  solicitante: string;
  mensaje: string | null;
  nombre_completo: string | null;
  correo_contacto: string | null;
  telefono: string | null;
  semestre: number | null;
  hoja_vida: string | null;
  estado: EstadoSol;
  creada: string;
  perfil: { nombre: string; programa: string; semestre: number } | null;
};

export default async function Detalle({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const db = await crearClienteServidor();
  const user = await usuarioActual(db);
  const op = await obtenerOportunidad(db, id);
  if (!op) notFound();

  const esCreador = op.creador === user.id;
  const { rol } = await rolActual(db, user.id);
  const esModerador = rol === "admin" && !esCreador;
  const { data } = await db
    .from("solicitud")
    .select("id, solicitante, mensaje, nombre_completo, correo_contacto, telefono, semestre, hoja_vida, estado, creada, perfil:perfil!solicitud_solicitante_fkey(nombre, programa, semestre)")
    .eq("oportunidad_id", id)
    .order("creada");
  const solicitudes = (data ?? []) as unknown as SolicitudFila[];
  const mia = solicitudes.find((s) => s.solicitante === user.id);
  const abierta = op.estado === "abierta" && (!op.fechaCierre || op.fechaCierre >= hoy());

  // Enlaces temporales (10 min) a las hojas de vida; el bucket es privado y la RLS solo deja leer al creador.
  const rutas = esCreador ? solicitudes.map((s) => s.hoja_vida).filter((r): r is string => !!r) : [];
  const { data: firmadas } = rutas.length ? await db.storage.from("hojas-de-vida").createSignedUrls(rutas, 600) : { data: [] };
  const enlaceHoja = new Map<string, string>((firmadas ?? []).flatMap((f) => (f.path && f.signedUrl ? [[f.path, f.signedUrl]] : [])));

  // La RLS solo devuelve los correos de personas con conexión aceptada.
  const { data: contactos } = await db.from("contacto").select("perfil_id, correo");
  const correo = new Map((contactos ?? []).map((c) => [c.perfil_id, c.correo]));

  const historial = await historialDeSolicitudes(db, solicitudes.map((s) => s.id));
  const { data: resumen } = esModerador ? await db.rpc("resumen_administracion") : { data: null };
  const totalPostulaciones = ((resumen ?? {}) as { postulaciones_por_oportunidad?: Record<string, number> }).postulaciones_por_oportunidad?.[op.id] ?? 0;

  const yo = await obtenerPerfil(db, user.id);
  const miMatch = !esCreador && !esModerador && yo ? calcularMatch(yo, op) : null;
  const personas = esCreador
    ? sugerirPersonas(op, await listarPerfiles(db))
        .filter((s) => !solicitudes.some((x) => x.solicitante === s.item.id))
        .slice(0, 5)
    : [];
  const { color, etiqueta, Icono } = VISUAL_TIPO[op.tipo];

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <div className="space-y-6 lg:col-span-2">
        <Link href="/explorar" className="inline-flex items-center gap-1.5 text-sm font-medium text-morado hover:underline">
          <IconoAtras tam={16} /> Volver a explorar
        </Link>

        <article className="overflow-hidden rounded-2xl border border-linea bg-white shadow-[0_1px_2px_rgba(34,29,82,.05)]">
          <div className="relative overflow-hidden p-6 text-white" style={{ background: color }}>
            <TrazoCircuito tam={200} className="absolute -right-6 -top-6 opacity-20" />
            <span className="relative inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider"><Icono tam={18} /> {etiqueta}</span>
            <h1 className="relative mt-2 text-2xl font-bold leading-tight tracking-tight sm:text-[28px]">{op.titulo}</h1>
            <p className="relative mt-2 text-sm text-white/90">Publicada por {op.creadorNombre ?? "un usuario"}</p>
            {op.estado === "cerrada" && <span className="relative mt-3 inline-block rounded-md bg-white px-2 py-0.5 text-xs font-medium text-tinta">Convocatoria cerrada</span>}
          </div>

          <div className="p-6">
            <dl className="grid grid-cols-2 gap-4 text-sm sm:grid-cols-4">
              <div><dt className="text-gris">Modalidad</dt><dd className="font-medium">{MODALIDADES[op.modalidad]}</dd></div>
              <div><dt className="text-gris">Cupos</dt><dd className="font-mono font-medium">{op.cupos ?? "Sin límite"}</dd></div>
              <div><dt className="text-gris">Inicio</dt><dd className="font-medium">{op.fechaInicio ? formatearFecha(op.fechaInicio) : "Ya abierta"}</dd></div>
              <div><dt className="text-gris">Cierre</dt><dd className="font-medium">{formatearFecha(op.fechaCierre)}</dd></div>
              {op.lugar && <div className="col-span-2"><dt className="text-gris">Lugar</dt><dd className="font-medium">{op.lugar}</dd></div>}
              <div className="col-span-2">
                <dt className="text-gris">Dirigida a</dt>
                <dd className="font-medium">
                  {op.dirigidaA ?? op.programaObjetivo ?? "Todos los programas"}
                  {!op.dirigidaA && op.semestreMin && ` · desde ${op.semestreMin}.º semestre`}
                </dd>
              </div>
            </dl>

            <h2 className="mt-7 font-semibold">Descripción</h2>
            <p className="mt-1.5 whitespace-pre-line text-[15px] leading-relaxed text-tinta/90">{op.descripcion}</p>
            {op.requisitos.length > 0 && (
              <>
                <h2 className="mt-6 font-semibold">Requisitos</h2>
                <ul className="mt-2 space-y-1.5 text-[15px] text-tinta/90">
                  {op.requisitos.map((r) => (
                    <li key={r} className="flex gap-2"><span aria-hidden="true" className="mt-[9px] size-1.5 shrink-0 rounded-full bg-morado" />{r}</li>
                  ))}
                </ul>
              </>
            )}
            {op.pideHojaVida && <p className="mt-4 rounded-lg bg-amarillo-50 px-3 py-2 text-sm">Esta convocatoria pide hoja de vida en PDF.</p>}
            <div className="mt-6 grid gap-5 sm:grid-cols-2">
              <div><h3 className="mb-2 text-sm font-semibold">Temas</h3><Chips items={op.intereses} tono="azul" /></div>
              <div><h3 className="mb-2 text-sm font-semibold">Habilidades</h3><Chips items={op.habilidades} /></div>
            </div>
            {op.horario.length > 0 ? (
              <>
                <h3 className="mb-2 mt-6 text-sm font-semibold">Horario</h3>
                <Chips items={op.horario.map(formatearBloque)} />
              </>
            ) : op.franjas.length > 0 && (
              <>
                <h3 className="mb-2 mt-6 text-sm font-semibold">Horarios</h3>
                <Chips
                  items={op.franjas.map((f) => {
                    const [d, fr] = f.split("-");
                    return `${DIAS[Number(d) - 1]} ${FRANJAS[fr as keyof typeof FRANJAS].toLowerCase()}`;
                  })}
                />
              </>
            )}
            {op.enlaceExterno && (
              <a href={op.enlaceExterno} target="_blank" rel="noopener noreferrer" className="mt-6 inline-flex items-center gap-1 text-sm font-medium text-morado underline">
                Más información en el sitio externo <IconoFlecha tam={14} />
              </a>
            )}
          </div>
        </article>

        {esCreador && (
          <Seccion
            titulo={`Postulaciones recibidas (${solicitudes.length})`}
            accion={
              <form action={cambiarEstadoOportunidad.bind(null, op.id, op.estado === "abierta" ? "cerrada" : "abierta")}>
                <button className={estiloBotonSecundario}>{op.estado === "abierta" ? "Cerrar convocatoria" : "Reabrir"}</button>
              </form>
            }
          >
            {solicitudes.length === 0 && <p className="text-sm text-gris">Aún no hay postulaciones. Mira las personas sugeridas.</p>}
            <ul className="divide-y divide-linea">
              {solicitudes.map((s) => (
                <li key={s.id} className="py-4 first:pt-0 last:pb-0">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="font-medium">{s.nombre_completo ?? s.perfil?.nombre ?? "Perfil oculto"}</p>
                      <p className="text-xs text-gris">
                        {[s.perfil?.programa, s.semestre && `${s.semestre}.º semestre`].filter(Boolean).join(" · ")}
                      </p>
                    </div>
                    {s.estado === "pendiente" ? (
                      <div className="flex gap-2">
                        <form action={responderSolicitud.bind(null, s.id, op.id, "rechazada")}>
                          <button className={estiloBotonSecundario}>Rechazar</button>
                        </form>
                        <form action={responderSolicitud.bind(null, s.id, op.id, "aceptada")}>
                          <button className={estiloBoton}>Aceptar</button>
                        </form>
                      </div>
                    ) : (
                      <EstadoSolicitud estado={s.estado} />
                    )}
                  </div>
                  {s.mensaje && <p className="mt-2 rounded-xl bg-morado-50/60 px-3 py-2 text-sm text-tinta">“{s.mensaje}”</p>}
                  <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm">
                    {s.correo_contacto && <a className="font-medium text-morado underline" href={`mailto:${s.correo_contacto}`}>{s.correo_contacto}</a>}
                    {s.telefono && <a className="font-medium text-morado underline" href={`tel:${s.telefono.replace(/ /g, "")}`}>{s.telefono}</a>}
                    {s.hoja_vida && enlaceHoja.get(s.hoja_vida) && (
                      <a className="font-medium text-morado underline" href={enlaceHoja.get(s.hoja_vida)} target="_blank" rel="noopener noreferrer">Ver hoja de vida (PDF)</a>
                    )}
                  </div>
                  <LineaTiempo eventos={historial.get(s.id) ?? []} />
                </li>
              ))}
            </ul>
          </Seccion>
        )}
      </div>

      <aside className="space-y-6 lg:pt-9">
        {esModerador && (
          <Seccion titulo="Moderación">
            <p className="text-sm text-gris">
              Como administración puedes cerrar o reabrir esta convocatoria. No ves los datos de contacto de las postulaciones: eso solo lo ve quien la publicó.
            </p>
            <p className="mt-3 text-sm"><span className="font-mono font-semibold">{totalPostulaciones}</span> postulaciones recibidas</p>
            <form action={moderarOportunidad.bind(null, op.id, op.estado === "abierta" ? "cerrada" : "abierta")} className="mt-3">
              <button className={estiloBotonSecundario}>{op.estado === "abierta" ? "Cerrar convocatoria" : "Reabrir convocatoria"}</button>
            </form>
          </Seccion>
        )}

        {!esCreador && !esModerador && (
          <Seccion titulo={mia ? "Tu postulación" : "Postúlate"}>
            {miMatch && (
              <div className="mb-4 space-y-3">
                <Puntaje valor={miMatch.puntaje} />
                <Razones resultado={miMatch} titulo />
                <DesgloseAfinidad resultado={miMatch} />
              </div>
            )}
            {mia ? (
              <div className="space-y-3 text-sm">
                <p className="flex items-center gap-2">Tu postulación: <EstadoSolicitud estado={mia.estado} /></p>
                {mia.estado === "aceptada" && correo.get(op.creador) && (
                  <p>Contacto: <a className="font-medium text-morado underline" href={`mailto:${correo.get(op.creador)}`}>{correo.get(op.creador)}</a></p>
                )}
                {mia.estado === "pendiente" && (
                  <form action={responderSolicitud.bind(null, mia.id, op.id, "cancelada")}>
                    <button className={estiloBotonSecundario}>Cancelar postulación</button>
                  </form>
                )}
                <LineaTiempo eventos={historial.get(mia.id) ?? []} />
              </div>
            ) : abierta && yo ? (
              <div id="postular">
                <FormularioPostulacion
                  oportunidadId={op.id}
                  pideHojaVida={op.pideHojaVida}
                  inicial={{ nombre: yo.nombre, correo: correo.get(user.id) ?? user.email ?? "", semestre: yo.semestre }}
                />
              </div>
            ) : (
              <p className="text-sm text-gris">Esta convocatoria ya no recibe postulaciones.</p>
            )}
          </Seccion>
        )}

        {esCreador && (
          <Seccion titulo="Personas sugeridas" id="personas">
            {personas.length === 0 && <p className="text-sm text-gris">No hay personas con afinidad de 40 % o más.</p>}
            <ul className="space-y-5">
              {personas.map(({ item, resultado }) => (
                <li key={item.id}>
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-medium">{item.nombre}</p>
                    <Puntaje valor={resultado.puntaje} />
                  </div>
                  <p className="mb-2 text-xs text-gris">{item.programa} · {item.semestre}.º semestre</p>
                  <Razones resultado={resultado} />
                </li>
              ))}
            </ul>
          </Seccion>
        )}
      </aside>
    </div>
  );
}
