import type { SupabaseClient } from "@supabase/supabase-js";
import type { Franja, OportunidadMatch, PerfilMatch } from "./match";
import type { Bloque } from "./horario";

export const TIPOS = {
  equipo: "Equipo",
  proyecto: "Proyecto",
  semillero: "Semillero",
  egresado: "Egresados",
  empresa: "Empresa aliada",
  intercambio: "Intercambio",
} as const;
export type Tipo = keyof typeof TIPOS;

export const MODALIDADES = { presencial: "Presencial", virtual: "Virtual", hibrida: "Híbrida" } as const;

export const PROGRAMAS = [
  "Bioingeniería",
  "Ingeniería Civil",
  "Ingeniería de Sistemas",
  "Ingeniería Electrónica",
  "Ingeniería Industrial",
  "Ingeniería Mecánica",
];

export const DIAS = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];
export const FRANJAS = { manana: "Mañana", tarde: "Tarde", noche: "Noche" } as const;

type FilaEtiqueta = { clase: "interes" | "habilidad"; etiqueta: { nombre: string } | null };
type FilaFranja = { dia: number; franja: keyof typeof FRANJAS };

const nombres = (filas: FilaEtiqueta[], clase: FilaEtiqueta["clase"]) =>
  filas.filter((f) => f.clase === clase && f.etiqueta).map((f) => f.etiqueta!.nombre);
const franjas = (filas: FilaFranja[]) => filas.map((f) => `${f.dia}-${f.franja}` as Franja);

export interface Oportunidad extends OportunidadMatch {
  titulo: string;
  tipo: Tipo;
  descripcion: string;
  requisitos: string[];
  modalidad: keyof typeof MODALIDADES;
  cupos: number | null;
  enlaceExterno: string | null;
  creadorNombre: string | null;
  fechaInicio: string | null;
  lugar: string | null;
  dirigidaA: string | null;
  pideHojaVida: boolean;
  horario: Bloque[];
}

const SELECT_OPORTUNIDAD = `
  id, creador, tipo, titulo, descripcion, requisitos, modalidad, cupos, fecha_cierre, estado,
  enlace_externo, programa_objetivo, semestre_min, semestre_max, fecha_inicio, lugar, dirigida_a, pide_hoja_vida,
  horario:oportunidad_horario(dia, hora_inicio, hora_fin),
  autor:perfil!oportunidad_creador_fkey(nombre),
  etiquetas:oportunidad_etiqueta(clase, etiqueta(nombre)),
  franjas:oportunidad_franja(dia, franja)`;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function aOportunidad(f: any): Oportunidad {
  return {
    id: f.id,
    creador: f.creador,
    creadorNombre: f.autor?.nombre ?? null,
    tipo: f.tipo,
    titulo: f.titulo,
    descripcion: f.descripcion,
    requisitos: f.requisitos,
    modalidad: f.modalidad,
    cupos: f.cupos,
    estado: f.estado,
    fechaCierre: f.fecha_cierre,
    enlaceExterno: f.enlace_externo,
    programaObjetivo: f.programa_objetivo,
    semestreMin: f.semestre_min,
    semestreMax: f.semestre_max,
    intereses: nombres(f.etiquetas, "interes"),
    habilidades: nombres(f.etiquetas, "habilidad"),
    franjas: franjas(f.franjas),
    fechaInicio: f.fecha_inicio,
    lugar: f.lugar,
    dirigidaA: f.dirigida_a,
    pideHojaVida: f.pide_hoja_vida,
    horario: (f.horario as { dia: number; hora_inicio: string; hora_fin: string }[])
      .map((h) => ({ dia: h.dia, inicio: h.hora_inicio.slice(0, 5), fin: h.hora_fin.slice(0, 5) }))
      .sort((a, b) => a.dia - b.dia || a.inicio.localeCompare(b.inicio)),
  };
}

export async function listarOportunidades(db: SupabaseClient): Promise<Oportunidad[]> {
  const { data, error } = await db.from("oportunidad").select(SELECT_OPORTUNIDAD).order("creado", { ascending: false });
  if (error) throw error;
  return data.map(aOportunidad);
}

export async function obtenerOportunidad(db: SupabaseClient, id: string): Promise<Oportunidad | null> {
  const { data, error } = await db.from("oportunidad").select(SELECT_OPORTUNIDAD).eq("id", id).maybeSingle();
  if (error) throw error;
  return data ? aOportunidad(data) : null;
}

export interface Perfil extends PerfilMatch {
  nombre: string;
  presentacion: string | null;
  visibilidad: "visible" | "oculto";
}

const SELECT_PERFIL = `
  id, nombre, programa, semestre, presentacion, visibilidad,
  etiquetas:perfil_etiqueta(clase, etiqueta(nombre)),
  franjas:disponibilidad(dia, franja)`;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function aPerfil(f: any): Perfil {
  return {
    id: f.id,
    nombre: f.nombre,
    programa: f.programa,
    semestre: f.semestre,
    presentacion: f.presentacion,
    visibilidad: f.visibilidad,
    intereses: nombres(f.etiquetas, "interes"),
    habilidades: nombres(f.etiquetas, "habilidad"),
    franjas: franjas(f.franjas),
  };
}

/** Perfiles que el usuario puede ver (RLS: visibles y no eliminados, más el propio). */
export async function listarPerfiles(db: SupabaseClient): Promise<Perfil[]> {
  const { data, error } = await db.from("perfil").select(SELECT_PERFIL).is("eliminado", null);
  if (error) throw error;
  return data.map(aPerfil);
}

export async function obtenerPerfil(db: SupabaseClient, id: string): Promise<Perfil | null> {
  const { data, error } = await db.from("perfil").select(SELECT_PERFIL).eq("id", id).maybeSingle();
  if (error) throw error;
  return data ? aPerfil(data) : null;
}

export async function listarEtiquetas(db: SupabaseClient): Promise<{ id: number; nombre: string }[]> {
  const { data, error } = await db.from("etiqueta").select("id, nombre").order("nombre");
  if (error) throw error;
  return data;
}

export async function usuarioActual(db: SupabaseClient) {
  const {
    data: { user },
  } = await db.auth.getUser();
  if (!user) throw new Error("Sin sesión");
  return user;
}

/** Tipos que el usuario actual puede publicar: admin todos; publicador los suyos; el resto ninguno. */
export async function tiposPublicables(db: SupabaseClient, userId: string): Promise<{ tipos: Tipo[]; admin: boolean; organizacion: string | null }> {
  const [{ data: admin }, { data: pub }] = await Promise.all([
    db.from("administrador").select("perfil_id").eq("perfil_id", userId).maybeSingle(),
    db.from("publicador").select("tipos, organizacion").eq("perfil_id", userId).maybeSingle(),
  ]);
  if (admin) return { tipos: Object.keys(TIPOS) as Tipo[], admin: true, organizacion: pub?.organizacion ?? null };
  return { tipos: (pub?.tipos ?? []) as Tipo[], admin: false, organizacion: pub?.organizacion ?? null };
}

/** Fecha de hoy (aaaa-mm-dd) en hora de Colombia, no en UTC: después de las 7 p. m. UTC ya es "mañana". */
export const hoy = () => new Date().toLocaleDateString("en-CA", { timeZone: "America/Bogota" });

export function formatearFecha(iso: string | null) {
  if (!iso) return "Sin fecha de cierre";
  return new Date(iso + "T12:00:00").toLocaleDateString("es-CO", { day: "numeric", month: "short", year: "numeric" });
}
