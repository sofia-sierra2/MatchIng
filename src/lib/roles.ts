/**
 * Los tres roles de MatchIng y lo que ve cada uno.
 *
 * La base de datos decide quién puede hacer qué (RLS y la función mi_rol()).
 * Este archivo solo define cómo se presenta cada rol en la interfaz: su nombre,
 * qué puede hacer y qué menú ve. Ver docs/roles-y-permisos.md.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import { TIPOS, type Tipo } from "./datos";

export type Rol = "admin" | "publicador" | "estudiante";

export interface InfoRol {
  rol: Rol;
  /** Tipos de oportunidad que puede publicar (vacío para el estudiante). */
  tipos: Tipo[];
  /** Organización a nombre de la cual publica (solo publicador). */
  organizacion: string | null;
  /** Cargo de la administración, p. ej. «Decanatura de Ingeniería». */
  cargo: string | null;
}

export const ROLES: Record<Rol, { nombre: string; corto: string; descripcion: string; puede: string[]; noPuede: string[] }> = {
  admin: {
    nombre: "Administración general",
    corto: "Administración",
    descripcion: "La Facultad o Decanatura. Decide quién publica y supervisa la plataforma.",
    puede: [
      "Dar, cambiar y quitar permisos para publicar",
      "Leer y responder las propuestas de los estudiantes",
      "Publicar convocatorias de cualquier tipo, incluidas egresados, empresas e intercambios",
      "Cerrar o reabrir cualquier convocatoria (moderación)",
      "Ver el resumen de la plataforma y el historial de cambios",
    ],
    noPuede: ["Postularse a convocatorias", "Ver los datos de contacto de las postulaciones ajenas"],
  },
  publicador: {
    nombre: "Estudiante con permiso para publicar",
    corto: "Publicador",
    descripcion: "Lidera un semillero, proyecto o grupo y la administración lo autorizó.",
    puede: [
      "Todo lo que hace un estudiante",
      "Publicar convocatorias de los tipos autorizados",
      "Revisar, aceptar o rechazar a quienes se postulan a sus convocatorias",
      "Cerrar o reabrir sus convocatorias",
    ],
    noPuede: ["Publicar tipos que no tiene autorizados", "Dar permisos a otras personas"],
  },
  estudiante: {
    nombre: "Estudiante",
    corto: "Estudiante",
    descripcion: "Explora, se postula y propone ideas a la Facultad.",
    puede: [
      "Recibir sugerencias según su perfil y explorar el catálogo",
      "Postularse y cancelar sus postulaciones pendientes",
      "Proponer temas o ideas y pedir permiso para publicar",
      "Ver sus datos y eliminar su cuenta",
    ],
    noPuede: ["Publicar convocatorias (necesita permiso de la administración)"],
  },
};

export async function rolActual(db: SupabaseClient, userId: string): Promise<InfoRol> {
  const [{ data: admin }, { data: pub }] = await Promise.all([
    db.from("administrador").select("cargo").eq("perfil_id", userId).maybeSingle(),
    db.from("publicador").select("tipos, organizacion").eq("perfil_id", userId).maybeSingle(),
  ]);
  if (admin) return { rol: "admin", tipos: Object.keys(TIPOS) as Tipo[], organizacion: pub?.organizacion ?? null, cargo: admin.cargo };
  if (pub) return { rol: "publicador", tipos: pub.tipos as Tipo[], organizacion: pub.organizacion, cargo: null };
  return { rol: "estudiante", tipos: [], organizacion: null, cargo: null };
}

/** Texto corto para la etiqueta de rol en la navegación. */
export function etiquetaRol(info: Pick<InfoRol, "rol" | "organizacion" | "cargo">) {
  if (info.rol === "admin") return info.cargo ?? ROLES.admin.corto;
  if (info.rol === "publicador") return info.organizacion ?? ROLES.publicador.corto;
  return ROLES.estudiante.corto;
}

export type ClaveIcono = "brujula" | "lista" | "mas" | "nodos" | "persona" | "tablero" | "escudo" | "buzon" | "historial";

export interface Enlace {
  href: string;
  /** Texto corto (barra inferior del celular). */
  etiqueta: string;
  /** Texto largo (barra lateral en computador). */
  largo: string;
  icono: ClaveIcono;
  destacado?: boolean;
  /** Si aparece en la barra inferior del celular (máximo 5). */
  movil: boolean;
}

/** Menú de cada rol: cada uno ve solo las páginas que le sirven. */
export function enlacesPara(rol: Rol): Enlace[] {
  if (rol === "admin") {
    return [
      { href: "/admin", etiqueta: "Resumen", largo: "Resumen", icono: "tablero", movil: true },
      { href: "/admin/permisos", etiqueta: "Permisos", largo: "Permisos para publicar", icono: "escudo", movil: true },
      { href: "/oportunidades/nueva", etiqueta: "Publicar", largo: "Publicar convocatoria", icono: "mas", destacado: true, movil: true },
      { href: "/admin/propuestas", etiqueta: "Propuestas", largo: "Propuestas", icono: "buzon", movil: true },
      { href: "/admin/oportunidades", etiqueta: "Convocatorias", largo: "Convocatorias", icono: "lista", movil: false },
      { href: "/conexiones", etiqueta: "Postulaciones", largo: "Postulaciones recibidas", icono: "nodos", movil: false },
      { href: "/admin/actividad", etiqueta: "Actividad", largo: "Historial de cambios", icono: "historial", movil: false },
      { href: "/perfil", etiqueta: "Perfil", largo: "Perfil", icono: "persona", movil: true },
    ];
  }
  const comunes = (centro: Enlace, conexiones: Enlace): Enlace[] => [
    { href: "/", etiqueta: "Descubrir", largo: "Descubrir", icono: "brujula", movil: true },
    { href: "/explorar", etiqueta: "Explorar", largo: "Explorar", icono: "lista", movil: true },
    centro,
    conexiones,
    { href: "/perfil", etiqueta: "Perfil", largo: "Perfil", icono: "persona", movil: true },
  ];
  if (rol === "publicador") {
    return comunes(
      { href: "/oportunidades/nueva", etiqueta: "Crear", largo: "Crear convocatoria", icono: "mas", destacado: true, movil: true },
      { href: "/conexiones", etiqueta: "Conexiones", largo: "Postulaciones y conexiones", icono: "nodos", movil: true },
    );
  }
  return comunes(
    { href: "/proponer", etiqueta: "Proponer", largo: "Proponer una idea", icono: "mas", destacado: true, movil: true },
    { href: "/conexiones", etiqueta: "Postulaciones", largo: "Mis postulaciones", icono: "nodos", movil: true },
  );
}

/**
 * Huella del rol: si cambia (le dieron o quitaron el permiso, cambiaron sus tipos u organización),
 * la interfaz se vuelve a dibujar. Ver src/components/vigilante-rol.tsx.
 */
export function huellaRol(info: Pick<InfoRol, "rol" | "tipos" | "organizacion">) {
  return [info.rol, [...info.tipos].sort().join(","), info.organizacion ?? ""].join("|");
}

/** Aviso que ve la persona cuando su rol cambia mientras usa la plataforma. */
export function avisoCambioRol(antes: Rol, ahora: Rol) {
  if (antes === ahora) return "Cambiaron tus permisos para publicar. Revisa tu perfil para ver los detalles.";
  if (ahora === "admin") return "Ahora tienes rol de administración general.";
  if (ahora === "publicador") return "¡La administración te dio permiso para publicar! Ya puedes crear convocatorias.";
  return antes === "admin" ? "Ya no tienes rol de administración." : "Ya no tienes permiso para publicar. Tus convocatorias siguen activas y puedes gestionarlas.";
}

/** Página de inicio de cada rol. */
export const INICIO: Record<Rol, string> = { admin: "/admin", publicador: "/", estudiante: "/" };
