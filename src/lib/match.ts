/**
 * Algoritmo de sugerencias v1 (documento técnico, sección 7).
 *
 *   Puntaje = 100 × (0,40 × intereses + 0,30 × habilidades
 *                    + 0,20 × disponibilidad + 0,10 × contexto)
 *
 * Funciones puras, sin acceso a la base de datos, para poder probarlas.
 */

export const PESOS = {
  intereses: 0.4,
  habilidades: 0.3,
  disponibilidad: 0.2,
  contexto: 0.1,
} as const;

export const PUNTAJE_MINIMO = 40;

/** Una franja se representa como "dia-franja", p. ej. "1-manana" (lunes en la mañana). */
export type Franja = `${number}-${"manana" | "tarde" | "noche"}`;

export interface PerfilMatch {
  id: string;
  programa: string;
  semestre: number;
  intereses: string[];
  habilidades: string[];
  franjas: Franja[];
}

export interface OportunidadMatch {
  id: string;
  creador: string;
  titulo?: string;
  estado: "abierta" | "cerrada";
  /** ISO yyyy-mm-dd; null = sin fecha de cierre. */
  fechaCierre: string | null;
  intereses: string[];
  habilidades: string[];
  franjas: Franja[];
  /** null = abierta a todos los programas. */
  programaObjetivo: string | null;
  semestreMin: number | null;
  semestreMax: number | null;
}

export interface Desglose {
  intereses: number;
  habilidades: number;
  disponibilidad: number;
  contexto: number;
}

export interface ResultadoMatch {
  puntaje: number;
  desglose: Desglose;
  razones: string[];
}

const normalizar = (s: string) => s.trim().toLocaleLowerCase("es");

function interseccion(a: string[], b: string[]): string[] {
  const enB = new Set(b.map(normalizar));
  const vistos = new Set<string>();
  return a.filter((x) => {
    const n = normalizar(x);
    if (!enB.has(n) || vistos.has(n)) return false;
    vistos.add(n);
    return true;
  });
}

/** Índice de Jaccard: |A ∩ B| / |A ∪ B|. Dos conjuntos vacíos dan 0. */
export function jaccard(a: string[], b: string[]): number {
  const A = new Set(a.map(normalizar));
  const B = new Set(b.map(normalizar));
  const union = new Set([...A, ...B]).size;
  if (union === 0) return 0;
  let comun = 0;
  for (const x of A) if (B.has(x)) comun++;
  return comun / union;
}

/** Proporción de lo requerido que se cubre. Si no se requiere nada, no hay barrera: 1. */
export function cobertura(requerido: string[], disponible: string[]): number {
  const R = new Set(requerido.map(normalizar));
  if (R.size === 0) return 1;
  const D = new Set(disponible.map(normalizar));
  let cubiertos = 0;
  for (const x of R) if (D.has(x)) cubiertos++;
  return cubiertos / R.size;
}

/** Contexto: mitad coincidencia de programa, mitad compatibilidad de semestre. */
export function contexto(perfil: PerfilMatch, op: OportunidadMatch): number {
  const programa =
    op.programaObjetivo === null || normalizar(op.programaObjetivo) === normalizar(perfil.programa)
      ? 1
      : 0;
  const semestre =
    (op.semestreMin === null || perfil.semestre >= op.semestreMin) &&
    (op.semestreMax === null || perfil.semestre <= op.semestreMax)
      ? 1
      : 0;
  return 0.5 * programa + 0.5 * semestre;
}

function listar(xs: string[]): string {
  if (xs.length <= 1) return xs.join("");
  return `${xs.slice(0, -1).join(", ")} y ${xs[xs.length - 1]}`;
}

export function calcularMatch(perfil: PerfilMatch, op: OportunidadMatch): ResultadoMatch {
  const desglose: Desglose = {
    intereses: jaccard(perfil.intereses, op.intereses),
    habilidades: cobertura(op.habilidades, perfil.habilidades),
    disponibilidad: cobertura(op.franjas, perfil.franjas),
    contexto: contexto(perfil, op),
  };

  const puntaje = Math.round(
    100 *
      (PESOS.intereses * desglose.intereses +
        PESOS.habilidades * desglose.habilidades +
        PESOS.disponibilidad * desglose.disponibilidad +
        PESOS.contexto * desglose.contexto),
  );

  const razones: string[] = [];
  const interesesComunes = interseccion(op.intereses, perfil.intereses);
  if (interesesComunes.length > 0) razones.push(`Coinciden en ${listar(interesesComunes.slice(0, 3))}`);
  const habilidades = interseccion(op.habilidades, perfil.habilidades);
  if (habilidades.length > 0) {
    razones.push(
      habilidades.length === new Set(op.habilidades.map(normalizar)).size
        ? `Tiene todas las habilidades pedidas (${listar(habilidades.slice(0, 3))})`
        : `Tiene ${habilidades.length} de ${new Set(op.habilidades.map(normalizar)).size} habilidades pedidas`,
    );
  }
  if (op.franjas.length > 0 && desglose.disponibilidad > 0) {
    razones.push(`Disponible en ${Math.round(desglose.disponibilidad * 100)} % de los horarios`);
  }
  if (op.programaObjetivo !== null && normalizar(op.programaObjetivo) === normalizar(perfil.programa)) {
    razones.push(`Pensada para ${op.programaObjetivo}`);
  }

  return { puntaje, desglose, razones };
}

/** ¿La oportunidad puede sugerirse hoy? Abierta y sin fecha de cierre vencida. */
export function estaVigente(op: OportunidadMatch, hoy: string): boolean {
  return op.estado === "abierta" && (op.fechaCierre === null || op.fechaCierre >= hoy);
}

export interface Sugerencia<T> {
  item: T;
  resultado: ResultadoMatch;
  /** true si no alcanzó el puntaje mínimo y se muestra solo para que la lista no quede vacía. */
  respaldo?: boolean;
}

/** RF-11: oportunidades para una persona, de mayor a menor puntaje. */
export function sugerirOportunidades<O extends OportunidadMatch>(
  perfil: PerfilMatch,
  oportunidades: O[],
  opciones: {
    hoy: string;
    descartadas?: Iterable<string>;
    minimo?: number;
    /**
     * Si menos de `respaldo` oportunidades alcanzan el mínimo, se completa la lista con las
     * vigentes de mayor puntaje (marcadas `respaldo: true`), para que un perfil nuevo
     * nunca vea la pantalla vacía cuando sí hay oportunidades abiertas.
     */
    respaldo?: number;
  },
): Sugerencia<O>[] {
  const descartadas = new Set(opciones.descartadas ?? []);
  const minimo = opciones.minimo ?? PUNTAJE_MINIMO;
  const ordenar = (a: Sugerencia<O>, b: Sugerencia<O>) =>
    b.resultado.puntaje - a.resultado.puntaje || a.item.id.localeCompare(b.item.id);
  const todas = oportunidades
    .filter((op) => op.creador !== perfil.id && !descartadas.has(op.id) && estaVigente(op, opciones.hoy))
    .map((op) => ({ item: op, resultado: calcularMatch(perfil, op) }))
    .sort(ordenar);
  const buenas = todas.filter((s) => s.resultado.puntaje >= minimo);
  const faltan = (opciones.respaldo ?? 0) - buenas.length;
  if (faltan <= 0) return buenas;
  const extra = todas
    .filter((s) => s.resultado.puntaje < minimo)
    .slice(0, faltan)
    .map((s) => ({
      ...s,
      respaldo: true,
      resultado: {
        ...s.resultado,
        razones: s.resultado.razones.length > 0 ? s.resultado.razones : ["Está abierta y puede interesarte"],
      },
    }));
  return [...buenas, ...extra];
}

/** RF-11: personas para una oportunidad, de mayor a menor puntaje. */
export function sugerirPersonas<P extends PerfilMatch>(
  op: OportunidadMatch,
  perfiles: P[],
  opciones: { minimo?: number } = {},
): Sugerencia<P>[] {
  const minimo = opciones.minimo ?? PUNTAJE_MINIMO;
  return perfiles
    .filter((p) => p.id !== op.creador)
    .map((p) => ({ item: p, resultado: calcularMatch(p, op) }))
    .filter((s) => s.resultado.puntaje >= minimo)
    .sort((a, b) => b.resultado.puntaje - a.resultado.puntaje || a.item.id.localeCompare(b.item.id));
}
