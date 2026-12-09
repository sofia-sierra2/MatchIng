"use server";

import { revalidatePath } from "next/cache";
import { crearClienteServidor } from "@/lib/supabase/server";
import { usuarioActual } from "@/lib/datos";
import { TIPOS_PROPUESTA, type TipoPropuesta } from "@/lib/propuestas";

export type EstadoPropuesta = { ok?: boolean; error?: string };

export async function enviarPropuesta(_previo: EstadoPropuesta, formData: FormData): Promise<EstadoPropuesta> {
  const db = await crearClienteServidor();
  const user = await usuarioActual(db);
  const tipo = String(formData.get("tipo") ?? "");
  const titulo = String(formData.get("titulo") ?? "").trim();
  const mensaje = String(formData.get("mensaje") ?? "").trim();
  if (!(tipo in TIPOS_PROPUESTA)) return { error: "Elige de qué se trata tu propuesta." };
  if (titulo.length < 5 || titulo.length > 120) return { error: "El título debe tener entre 5 y 120 caracteres." };
  if (mensaje.length < 20 || mensaje.length > 2000) return { error: "Cuéntanos un poco más: entre 20 y 2000 caracteres." };

  const { error } = await db.from("propuesta").insert({ autor: user.id, tipo: tipo as TipoPropuesta, titulo, mensaje });
  if (error) return { error: "No se pudo enviar. Intenta de nuevo." };
  await db.from("evento_metrica").insert({ tipo: "propuesta_enviada" });
  revalidatePath("/proponer");
  return { ok: true };
}
