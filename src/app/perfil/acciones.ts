"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { crearClienteServidor } from "@/lib/supabase/server";
import { FRANJAS, PROGRAMAS, usuarioActual } from "@/lib/datos";

export async function guardarPerfil(formData: FormData) {
  const db = await crearClienteServidor();
  const user = await usuarioActual(db);
  const texto = (k: string) => String(formData.get(k) ?? "").trim();

  const programa = texto("programa");
  if (!PROGRAMAS.includes(programa)) throw new Error("Programa no válido");

  const { error } = await db
    .from("perfil")
    .update({
      nombre: texto("nombre"),
      programa,
      semestre: Number(texto("semestre")),
      presentacion: texto("presentacion") || null,
      visibilidad: texto("visibilidad") === "oculto" ? "oculto" : "visible",
    })
    .eq("id", user.id);
  if (error) throw new Error("No se pudo guardar: " + error.message);

  await db.from("perfil_etiqueta").delete().eq("perfil_id", user.id);
  const etiquetas = [
    ...formData.getAll("intereses").map((id) => ({ perfil_id: user.id, etiqueta_id: Number(id), clase: "interes" })),
    ...formData.getAll("habilidades").map((id) => ({ perfil_id: user.id, etiqueta_id: Number(id), clase: "habilidad" })),
  ];
  if (etiquetas.length) await db.from("perfil_etiqueta").insert(etiquetas);

  await db.from("disponibilidad").delete().eq("perfil_id", user.id);
  const franjas = formData
    .getAll("franjas")
    .map((f) => String(f).split("-"))
    .filter(([dia, franja]) => Number(dia) >= 1 && Number(dia) <= 7 && franja in FRANJAS)
    .map(([dia, franja]) => ({ perfil_id: user.id, dia: Number(dia), franja }));
  if (franjas.length) await db.from("disponibilidad").insert(franjas);

  revalidatePath("/", "layout");
}

/** RF-12: «ahora no». La sugerencia descartada no vuelve a aparecer. */
export async function descartarSugerencia(oportunidadId: string, puntaje: number, razones: string[]) {
  const db = await crearClienteServidor();
  const user = await usuarioActual(db);
  const { error } = await db.from("sugerencia").upsert({
    perfil_id: user.id,
    oportunidad_id: oportunidadId,
    puntaje,
    razones,
    estado: "descartada",
    actualizada: new Date().toISOString(),
  });
  if (error) throw new Error(error.message);
  await db.from("evento_metrica").insert({ tipo: "sugerencia_descartada" });
  revalidatePath("/", "layout");
}

/** RF-14: eliminar la cuenta propia. La función de la base de datos solo borra la de quien la llama. */
export async function eliminarCuenta(formData: FormData) {
  if (String(formData.get("confirmar_eliminar") ?? "").trim() !== "ELIMINAR") {
    throw new Error("Escribe ELIMINAR para confirmar.");
  }
  const db = await crearClienteServidor();
  // Primero las hojas de vida: la base borra el resto en cascada, pero no los archivos.
  const user = await usuarioActual(db);
  const { data: archivos } = await db.storage.from("hojas-de-vida").list(user.id);
  if (archivos?.length) await db.storage.from("hojas-de-vida").remove(archivos.map((a) => `${user.id}/${a.name}`));
  const { error } = await db.rpc("eliminar_mi_cuenta");
  if (error) throw new Error("No se pudo eliminar la cuenta: " + error.message);
  await db.auth.signOut();
  redirect("/entrar");
}
