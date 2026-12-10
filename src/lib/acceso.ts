/**
 * Reglas de acceso que se usan en el servidor de Next.js. La base de datos repite
 * la validación del dominio (hook y trigger en auth.users), así que esto solo da
 * una respuesta rápida y legible antes de llamar a Supabase.
 */
export const DOMINIO_INSTITUCIONAL = "javeriana.edu.co";

export function normalizarCorreo(correo: string) {
  return correo.trim().toLowerCase();
}

/** Exactamente usuario@javeriana.edu.co: sin subdominios ni sufijos. */
export function esCorreoInstitucional(correo: string) {
  const c = normalizarCorreo(correo);
  const partes = c.split("@");
  return partes.length === 2 && /^[^\s@]+$/.test(partes[0]) && partes[1] === DOMINIO_INSTITUCIONAL;
}

export function esSupabaseLocal(url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "") {
  try {
    const { hostname } = new URL(url);
    return hostname === "127.0.0.1" || hostname === "localhost";
  } catch {
    return false;
  }
}

/**
 * Botones de «entrar como usuario de prueba».
 *
 * - En local: DEMO_MODE=true basta.
 * - En la nube (sitio de demostración): además hace falta DEMO_EN_NUBE=true. Así un
 *   despliegue de producción que herede DEMO_MODE=true por error no abre la puerta.
 */
export function modoDemo(env: Record<string, string | undefined> = process.env) {
  if (env.DEMO_MODE !== "true") return false;
  const url = env.NEXT_PUBLIC_SUPABASE_URL ?? "";
  return esSupabaseLocal(url) || (env.DEMO_EN_NUBE === "true" && esUrlValida(url));
}

/**
 * Sitio de demostración en la nube: solo se entra con cuentas inventadas. El ingreso con
 * correo @javeriana.edu.co queda apagado para que ningún estudiante real cree una cuenta
 * mientras Jurídica no defina el tratamiento de datos (Ley 1581).
 */
export function sitioDemo(env: Record<string, string | undefined> = process.env) {
  return modoDemo(env) && !esSupabaseLocal(env.NEXT_PUBLIC_SUPABASE_URL ?? "");
}

function esUrlValida(url: string) {
  try {
    return new URL(url).protocol === "https:";
  } catch {
    return false;
  }
}
