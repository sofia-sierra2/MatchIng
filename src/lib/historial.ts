/**
 * Lectura del historial de cambios (tablas historial_solicitud e historial_permiso).
 * Solo los triggers de la base de datos escriben el historial; la RLS decide quién lo lee:
 * postulaciones → quien se postuló, quien publicó y la administración;
 * permisos → la persona y la administración.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import { TIPOS, type Tipo } from "./datos";

export type EstadoSolicitud = "pendiente" | "aceptada" | "rechazada" | "cancelada";

export interface EventoSolicitud {
  id: number;
  solicitudId: string;
  oportunidadId: string;
  oportunidad: string | null;
  actor: string | null;
  anterior: EstadoSolicitud | null;
  nuevo: EstadoSolicitud;
  fecha: string;
}

export interface EventoPermiso {
  id: number;
  persona: string | null;
  actor: string | null;
  accion: "autorizado" | "modificado" | "revocado";
  tipos: Tipo[];
  organizacion: string;
  fecha: string;
}

type FilaSolicitud = {
  id: number; solicitud_id: string; oportunidad_id: string; estado_anterior: EstadoSolicitud | null; estado_nuevo: EstadoSolicitud; fecha: string;
  actor_nombre: string | null; oportunidad: { titulo: string } | null;
};
type FilaPermiso = {
  id: number; accion: EventoPermiso["accion"]; tipos: Tipo[]; organizacion: string; fecha: string;
  actor_nombre: string | null; persona: { nombre: string } | null;
};

const SELECT_SOLICITUD =
  "id, solicitud_id, oportunidad_id, estado_anterior, estado_nuevo, fecha, actor_nombre, oportunidad(titulo)";
const SELECT_PERMISO =
  "id, accion, tipos, organizacion, fecha, actor_nombre, persona:perfil!historial_permiso_perfil_id_fkey(nombre)";

const aSolicitud = (f: FilaSolicitud): EventoSolicitud => ({
  id: f.id, solicitudId: f.solicitud_id, oportunidadId: f.oportunidad_id, oportunidad: f.oportunidad?.titulo ?? null,
  actor: f.actor_nombre, anterior: f.estado_anterior, nuevo: f.estado_nuevo, fecha: f.fecha,
});
const aPermiso = (f: FilaPermiso): EventoPermiso => ({
  id: f.id, persona: f.persona?.nombre ?? null, actor: f.actor_nombre, accion: f.accion, tipos: f.tipos, organizacion: f.organizacion, fecha: f.fecha,
});

export async function historialDeSolicitudes(db: SupabaseClient, solicitudes: string[]): Promise<Map<string, EventoSolicitud[]>> {
  const porSolicitud = new Map<string, EventoSolicitud[]>();
  if (solicitudes.length === 0) return porSolicitud;
  const { data } = await db.from("historial_solicitud").select(SELECT_SOLICITUD).in("solicitud_id", solicitudes).order("fecha").order("id");
  for (const e of ((data ?? []) as unknown as FilaSolicitud[]).map(aSolicitud)) {
    porSolicitud.set(e.solicitudId, [...(porSolicitud.get(e.solicitudId) ?? []), e]);
  }
  return porSolicitud;
}

export async function historialDePermisos(db: SupabaseClient, perfilId?: string, limite = 50): Promise<EventoPermiso[]> {
  let q = db.from("historial_permiso").select(SELECT_PERMISO).order("fecha", { ascending: false }).order("id", { ascending: false }).limit(limite);
  if (perfilId) q = q.eq("perfil_id", perfilId);
  const { data } = await q;
  return ((data ?? []) as unknown as FilaPermiso[]).map(aPermiso);
}

export async function actividadReciente(db: SupabaseClient, limite = 60) {
  const [{ data }, permisos] = await Promise.all([
    db.from("historial_solicitud").select(SELECT_SOLICITUD).order("fecha", { ascending: false }).order("id", { ascending: false }).limit(limite),
    historialDePermisos(db, undefined, limite),
  ]);
  const solicitudes = ((data ?? []) as unknown as FilaSolicitud[]).map(aSolicitud);
  return [
    ...solicitudes.map((e) => ({ clase: "postulacion" as const, fecha: e.fecha, clave: `s${e.id}`, evento: e })),
    ...permisos.map((e) => ({ clase: "permiso" as const, fecha: e.fecha, clave: `p${e.id}`, evento: e })),
  ]
    .sort((a, b) => b.fecha.localeCompare(a.fecha))
    .slice(0, limite);
}

export const NOMBRE_ESTADO: Record<EstadoSolicitud, string> = {
  pendiente: "Pendiente",
  aceptada: "Aceptada",
  rechazada: "Rechazada",
  cancelada: "Cancelada",
};

/** «Postulación enviada», «Aceptada por Ana»… Sin actor = cambio del sistema (p. ej. datos de prueba). */
export function textoEventoSolicitud(e: Pick<EventoSolicitud, "anterior" | "nuevo" | "actor">) {
  const quien = e.actor ?? "el sistema";
  if (e.anterior === null) return e.nuevo === "pendiente" ? `Postulación enviada por ${quien}` : `Registrada como ${NOMBRE_ESTADO[e.nuevo].toLowerCase()} por ${quien}`;
  if (e.nuevo === "cancelada") return `Cancelada por ${quien}`;
  return `${NOMBRE_ESTADO[e.nuevo]} por ${quien}`;
}

export function textoEventoPermiso(e: Pick<EventoPermiso, "accion" | "actor" | "tipos" | "organizacion">) {
  const quien = e.actor ?? "el sistema";
  const tipos = e.tipos.map((t) => TIPOS[t]).join(", ");
  if (e.accion === "revocado") return `${quien} quitó el permiso para publicar (${e.organizacion})`;
  if (e.accion === "modificado") return `${quien} cambió el permiso: ${tipos} como ${e.organizacion}`;
  return `${quien} dio permiso para publicar ${tipos} como ${e.organizacion}`;
}

export function formatearMomento(iso: string) {
  return new Date(iso).toLocaleString("es-CO", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "America/Bogota" });
}
