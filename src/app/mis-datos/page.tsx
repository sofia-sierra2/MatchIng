import Link from "next/link";
import { crearClienteServidor } from "@/lib/supabase/server";
import { DIAS, FRANJAS, obtenerPerfil, usuarioActual } from "@/lib/datos";
import { EncabezadoPagina, MarcaBorrador, Seccion } from "@/components/ui";
import { IconoAtras } from "@/components/iconos";

/** RF-14 (consulta): todo lo que MatchIng guarda de la persona, en una sola página. */
export default async function MisDatos() {
  const db = await crearClienteServidor();
  const user = await usuarioActual(db);
  const [perfil, contacto, consentimientos, solicitudes, publicaciones, sugerencias, propuestas, publicador] = await Promise.all([
    obtenerPerfil(db, user.id),
    db.from("contacto").select("correo").eq("perfil_id", user.id).maybeSingle(),
    db.from("consentimiento").select("aviso_version, aceptado_en, revocado_en").eq("usuario_id", user.id),
    db.from("solicitud").select("mensaje, nombre_completo, correo_contacto, telefono, semestre, hoja_vida, estado, creada, oportunidad(titulo)").eq("solicitante", user.id),
    db.from("oportunidad").select("titulo, tipo, estado, creado").eq("creador", user.id),
    db.from("sugerencia").select("estado, puntaje, oportunidad(titulo)").eq("perfil_id", user.id),
    db.from("propuesta").select("tipo, titulo, mensaje, estado, creada").eq("autor", user.id),
    db.from("publicador").select("organizacion, tipos, autorizado_en").eq("perfil_id", user.id).maybeSingle(),
  ]);

  const fila = (k: string, v: React.ReactNode) => (
    <div className="grid grid-cols-3 gap-3 py-2.5 text-sm">
      <dt className="text-gris">{k}</dt>
      <dd className="col-span-2 break-words">{v || <span className="text-gris">—</span>}</dd>
    </div>
  );

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Link href="/perfil#tus-datos" className="inline-flex items-center gap-1.5 text-sm font-medium text-morado hover:underline"><IconoAtras tam={16} /> Volver al perfil</Link>
      <EncabezadoPagina titulo="Mis datos" descripcion="Todo lo que MatchIng guarda sobre ti. Puedes corregirlo desde tu perfil." accion={<MarcaBorrador />} />

      <Seccion titulo="Perfil">
        <dl className="divide-y divide-linea">
          {fila("Correo", contacto.data?.correo)}
          {fila("Nombre", perfil?.nombre)}
          {fila("Programa", perfil?.programa)}
          {fila("Semestre", perfil?.semestre)}
          {fila("Presentación", perfil?.presentacion)}
          {fila("Visibilidad", perfil?.visibilidad === "oculto" ? "Oculto" : "Visible")}
          {fila("Intereses", perfil?.intereses.join(", "))}
          {fila("Habilidades", perfil?.habilidades.join(", "))}
          {fila("Disponibilidad", perfil?.franjas.map((f) => { const [d, fr] = f.split("-"); return `${DIAS[Number(d) - 1]} ${FRANJAS[fr as keyof typeof FRANJAS].toLowerCase()}`; }).join(", "))}
        </dl>
      </Seccion>

      <Seccion titulo="Autorizaciones">
        <ul className="space-y-1 text-sm">
          {(consentimientos.data ?? []).map((c) => (
            <li key={c.aceptado_en}>Aviso {c.aviso_version}: aceptado el {new Date(c.aceptado_en).toLocaleString("es-CO")}{c.revocado_en && `, revocado el ${new Date(c.revocado_en).toLocaleString("es-CO")}`}</li>
          ))}
        </ul>
      </Seccion>

      <Seccion titulo={`Postulaciones enviadas (${solicitudes.data?.length ?? 0})`}>
        <ul className="space-y-2 text-sm">
          {(solicitudes.data ?? []).map((s, i) => (
            <li key={i}>
              <span className="font-medium">{(s.oportunidad as unknown as { titulo: string } | null)?.titulo}</span> · {s.estado} · {new Date(s.creada).toLocaleDateString("es-CO")}
              {s.mensaje && <span className="block text-gris">“{s.mensaje}”</span>}
              {s.nombre_completo && (
                <span className="block text-xs text-gris">
                  Compartiste: {s.nombre_completo} · {s.correo_contacto} · {s.telefono} · {s.semestre}.º semestre{s.hoja_vida ? " · hoja de vida (PDF)" : ""}
                </span>
              )}
            </li>
          ))}
        </ul>
      </Seccion>

      <Seccion titulo={`Publicaciones (${publicaciones.data?.length ?? 0})`}>
        <ul className="space-y-1 text-sm">
          {(publicaciones.data ?? []).map((p, i) => <li key={i}>{p.titulo} · {p.tipo} · {p.estado}</li>)}
        </ul>
      </Seccion>

      <Seccion titulo={`Propuestas a la Facultad (${propuestas.data?.length ?? 0})`}>
        <ul className="space-y-2 text-sm">
          {(propuestas.data ?? []).map((p, i) => (
            <li key={i}><span className="font-medium">{p.titulo}</span> · {p.tipo} · {p.estado}<span className="block text-gris">“{p.mensaje}”</span></li>
          ))}
        </ul>
        {publicador.data && <p className="mt-3 text-xs text-gris">Autorización para publicar: {publicador.data.organizacion} ({publicador.data.tipos.join(", ")}).</p>}
      </Seccion>

      <Seccion titulo={`Sugerencias descartadas (${sugerencias.data?.length ?? 0})`}>
        <ul className="space-y-1 text-sm">
          {(sugerencias.data ?? []).map((s, i) => <li key={i}>{(s.oportunidad as unknown as { titulo: string } | null)?.titulo} · {s.estado}</li>)}
        </ul>
        <p className="mt-3 text-xs text-gris">Lo guardado y tus candidatos viven solo en este navegador; no los recibimos.</p>
      </Seccion>
    </div>
  );
}
