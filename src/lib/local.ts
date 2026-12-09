/**
 * Datos que en el demo viven solo en el navegador (no hay tablas para ellos todavía):
 * guardadas, candidatos para tus publicaciones y personas descartadas.
 * Toda lectura o escritura tolera que el almacenamiento no exista o falle.
 */
export const CLAVES = {
  guardadas: "matching:guardadas",
  candidatos: "matching:candidatos",
  personasDescartadas: "matching:personas-descartadas",
} as const;

export function leerLista<T>(clave: string): T[] {
  try {
    const v = JSON.parse(window.localStorage.getItem(clave) ?? "[]");
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}

export function escribirLista<T>(clave: string, lista: T[]) {
  try {
    window.localStorage.setItem(clave, JSON.stringify(lista));
  } catch {
    // Sin almacenamiento (modo privado o bloqueado): la acción vale solo para esta visita.
  }
}

export function agregar<T extends { clave: string }>(clave: string, item: T) {
  escribirLista(clave, [item, ...leerLista<T>(clave).filter((x) => x.clave !== item.clave)]);
}

export function quitar<T extends { clave: string }>(clave: string, id: string) {
  escribirLista(clave, leerLista<T>(clave).filter((x) => x.clave !== id));
}
