/**
 * Cuentas inventadas con las que se entra en modo demo (las crea scripts/seed.ts).
 * Todas usan el dominio reservado demo.matching.test, que nunca recibe correo.
 *
 * En local solo hay Valentina y el administrador con clave; prueba1 a prueba5 usan
 * @javeriana.edu.co y entran con el enlace del buzón local. En el sitio de demostración
 * en la nube no se envían correos, así que prueba1 a prueba5 se crean con clave en
 * demo.matching.test y aparecen también como botones.
 */
export const DOMINIO_DEMO = "demo.matching.test";

export type UsuarioPrueba = { clave: string; correo: string; nombre: string; detalle: string };

const BASE: UsuarioPrueba[] = [
  { clave: "demo", correo: `demo@${DOMINIO_DEMO}`, nombre: "Valentina", detalle: "Estudiante de Sistemas, ya publicó y recibió postulaciones" },
  { clave: "admin", correo: `admin@${DOMINIO_DEMO}`, nombre: "Administrador", detalle: "Autoriza publicadores y lee las propuestas" },
];

const NUBE: UsuarioPrueba[] = [
  { clave: "prueba1", correo: `prueba1@${DOMINIO_DEMO}`, nombre: "Prueba Uno", detalle: "Sistemas, 7.º semestre" },
  { clave: "prueba2", correo: `prueba2@${DOMINIO_DEMO}`, nombre: "Prueba Dos", detalle: "Industrial, 5.º semestre" },
  { clave: "prueba3", correo: `prueba3@${DOMINIO_DEMO}`, nombre: "Prueba Tres", detalle: "Electrónica, publica para un semillero" },
  { clave: "prueba4", correo: `prueba4@${DOMINIO_DEMO}`, nombre: "Prueba Cuatro", detalle: "Civil, 3.er semestre" },
  { clave: "prueba5", correo: `prueba5@${DOMINIO_DEMO}`, nombre: "Prueba Cinco", detalle: "Bioingeniería, administradora" },
];

export function usuariosDePrueba(enNube: boolean) {
  return enNube ? [...BASE, ...NUBE] : BASE;
}

export function usuarioDePrueba(clave: string, enNube: boolean) {
  return usuariosDePrueba(enNube).find((u) => u.clave === clave) ?? null;
}
