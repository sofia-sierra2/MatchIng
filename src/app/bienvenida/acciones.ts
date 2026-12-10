"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { crearClienteServidor } from "@/lib/supabase/server";
import { usuarioActual } from "@/lib/datos";
import { COOKIE_ONBOARDING } from "@/lib/onboarding";

/** Cierra el onboarding. Si falta el consentimiento de la versión vigente, lo exige y lo registra. */
export async function terminarBienvenida(formData: FormData) {
  const db = await crearClienteServidor();
  const user = await usuarioActual(db);
  const version = String(formData.get("aviso_version") ?? "");

  if (formData.get("requiere_consentimiento") === "si") {
    if (formData.get("acepto") !== "si" || !version) throw new Error("Debes aceptar el aviso de privacidad para continuar.");
    const { error } = await db.from("consentimiento").insert({ usuario_id: user.id, aviso_version: version });
    if (error) throw new Error("No se pudo registrar tu consentimiento: " + error.message);
  }

  (await cookies()).set(COOKIE_ONBOARDING, "1", { httpOnly: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 365 });
  redirect("/");
}
