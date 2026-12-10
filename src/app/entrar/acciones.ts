"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { crearClienteServidor } from "@/lib/supabase/server";
import { crearClienteServicio } from "@/lib/supabase/servicio";
import { esCorreoInstitucional, modoDemo, normalizarCorreo, sitioDemo } from "@/lib/acceso";
import { usuarioDePrueba } from "@/lib/usuarios-prueba";

const CLAVE_DEMO = "demo-matching-2026";

export type EstadoEntrar = { paso: "correo" | "codigo"; correo?: string; error?: string; aviso?: string };

/** Paso 1: pedir el enlace (y el código) al correo institucional. */
const APAGADO_EN_DEMO = "En el sitio de demostración solo se entra con las cuentas de prueba.";

export async function pedirEnlace(_previo: EstadoEntrar, formData: FormData): Promise<EstadoEntrar> {
  if (sitioDemo()) return { paso: "correo", error: APAGADO_EN_DEMO };
  const correo = normalizarCorreo(String(formData.get("correo") ?? ""));
  if (!esCorreoInstitucional(correo)) {
    return { paso: "correo", correo, error: "Usa tu correo institucional @javeriana.edu.co." };
  }

  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0].trim() ?? h.get("x-real-ip") ?? null;
  const { data: permitido, error: errorLimite } = await crearClienteServicio().rpc("registrar_intento_acceso", { correo, ip });
  if (errorLimite) return { paso: "correo", correo, error: "No pudimos verificar el límite de intentos. Intenta de nuevo." };
  if (!permitido) {
    return { paso: "correo", correo, error: "Hiciste demasiados intentos. Espera 15 minutos y vuelve a intentarlo." };
  }

  const origen = `${h.get("x-forwarded-proto") ?? "http"}://${h.get("host")}`;
  const db = await crearClienteServidor();
  const { error } = await db.auth.signInWithOtp({
    email: correo,
    options: { shouldCreateUser: true, emailRedirectTo: `${origen}/auth/confirmar` },
  });
  if (error) {
    if (error.status === 403) return { paso: "correo", correo, error: "Solo se puede entrar con un correo @javeriana.edu.co." };
    if (error.status === 429) {
      return { paso: "codigo", correo, aviso: "Ya te enviamos un enlace hace poco. Espera un minuto si necesitas otro." };
    }
    return { paso: "correo", correo, error: "No pudimos enviar el enlace. Intenta de nuevo en un momento." };
  }
  return { paso: "codigo", correo };
}

/** Paso 2 (opcional): escribir el código de 6 dígitos del mismo correo. */
export async function verificarCodigo(_previo: EstadoEntrar, formData: FormData): Promise<EstadoEntrar> {
  if (sitioDemo()) return { paso: "correo", error: APAGADO_EN_DEMO };
  const correo = normalizarCorreo(String(formData.get("correo") ?? ""));
  const codigo = String(formData.get("codigo") ?? "").replace(/\D/g, "");
  if (!esCorreoInstitucional(correo) || codigo.length !== 6) {
    return { paso: "codigo", correo, error: "Escribe los 6 dígitos del código que llegó a tu correo." };
  }
  const db = await crearClienteServidor();
  const { data, error } = await db.auth.verifyOtp({ email: correo, token: codigo, type: "email" });
  if (error || !data.user) return { paso: "codigo", correo, error: "El código no es válido o ya venció. Pide un enlace nuevo." };
  // Se decide aquí y no solo en el middleware: tras una server action, la redirección del
  // middleware muestra /registro pero deja "/" en la barra de direcciones.
  const { data: perfil } = await db.from("perfil").select("id").eq("id", data.user.id).maybeSingle();
  redirect(perfil ? "/" : "/registro");
}

/** Usuarios de prueba: solo con modo demo (ver modoDemo en src/lib/acceso.ts). */
export async function entrarComoPrueba(formData: FormData) {
  if (!modoDemo()) throw new Error("El acceso con usuarios de prueba está desactivado.");
  const usuario = usuarioDePrueba(String(formData.get("usuario") ?? ""), sitioDemo());
  if (!usuario) throw new Error("Usuario de prueba desconocido.");
  const db = await crearClienteServidor();
  const { error } = await db.auth.signInWithPassword({ email: usuario.correo, password: CLAVE_DEMO });
  if (error) throw new Error("No se pudo entrar. ¿Corriste `npm run seed`? " + error.message);
  redirect("/");
}

export async function salir() {
  const db = await crearClienteServidor();
  await db.auth.signOut();
  redirect("/entrar");
}
