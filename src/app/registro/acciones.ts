"use server";

import { redirect } from "next/navigation";
import { crearClienteServidor } from "@/lib/supabase/server";
import { PROGRAMAS, usuarioActual } from "@/lib/datos";

/** Primer ingreso: consentimiento obligatorio y perfil mínimo. El correo sale de la sesión, no del formulario. */
export async function completarRegistro(formData: FormData) {
  const db = await crearClienteServidor();
  const user = await usuarioActual(db);
  const texto = (k: string) => String(formData.get(k) ?? "").trim();

  const avisoVersion = texto("aviso_version");
  if (formData.get("acepto") !== "si" || !avisoVersion) throw new Error("Debes aceptar el aviso de privacidad para continuar.");
  const programa = texto("programa");
  if (!PROGRAMAS.includes(programa)) throw new Error("Programa no válido");

  const { error: errorConsentimiento } = await db
    .from("consentimiento")
    .insert({ usuario_id: user.id, aviso_version: avisoVersion });
  if (errorConsentimiento) throw new Error("No se pudo registrar el consentimiento: " + errorConsentimiento.message);

  const { error } = await db.from("perfil").insert({
    id: user.id,
    nombre: texto("nombre"),
    programa,
    semestre: Number(texto("semestre")),
  });
  if (error) throw new Error("No se pudo crear el perfil: " + error.message);
  await db.from("contacto").insert({ perfil_id: user.id, correo: user.email });

  redirect("/bienvenida");
}
