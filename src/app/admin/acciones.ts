"use server";

import { revalidatePath } from "next/cache";
import { crearClienteServidor } from "@/lib/supabase/server";
import { TIPOS } from "@/lib/datos";
import { ESTADOS_PROPUESTA } from "@/lib/propuestas";

export type EstadoAdmin = { ok?: string; error?: string };

export async function autorizarPublicador(_previo: EstadoAdmin, formData: FormData): Promise<EstadoAdmin> {
  const db = await crearClienteServidor();
  const correo = String(formData.get("correo") ?? "").trim().toLowerCase();
  const organizacion = String(formData.get("organizacion") ?? "").trim();
  const tipos = formData.getAll("tipos").map(String).filter((t) => t in TIPOS);
  if (!correo.includes("@")) return { error: "Escribe el correo institucional de la persona." };
  if (organizacion.length < 2) return { error: "Indica a qué semillero, grupo u organización representa." };
  if (tipos.length === 0) return { error: "Elige al menos un tipo de oportunidad." };

  const { error } = await db.rpc("autorizar_publicador", { correo, tipos, organizacion });
  if (error) {
    if (error.message.includes("ningún perfil")) return { error: "No hay ningún perfil con ese correo. La persona debe entrar a MatchIng primero." };
    return { error: "No se pudo autorizar. ¿Tienes rol de administrador?" };
  }
  revalidatePath("/admin");
  return { ok: `${correo} ya puede publicar.` };
}

export async function revocarPublicador(perfilId: string) {
  const db = await crearClienteServidor();
  const { error } = await db.from("publicador").delete().eq("perfil_id", perfilId);
  if (error) throw new Error("No se pudo revocar: " + error.message);
  revalidatePath("/admin");
}

export async function cambiarEstadoPropuesta(id: string, formData: FormData) {
  const estado = String(formData.get("estado") ?? "");
  if (!(estado in ESTADOS_PROPUESTA)) throw new Error("Estado no válido");
  const db = await crearClienteServidor();
  const { error } = await db.from("propuesta").update({ estado }).eq("id", id);
  if (error) throw new Error("No se pudo actualizar: " + error.message);
  revalidatePath("/admin");
}
