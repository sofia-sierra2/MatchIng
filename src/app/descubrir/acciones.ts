"use server";

import { crearClienteServidor } from "@/lib/supabase/server";
import { usuarioActual } from "@/lib/datos";

export type Resultado = { ok: true } | { ok: false; error: string };

/** «Ahora no»: la sugerencia descartada no vuelve a aparecer (RF-12). */
export async function ahoraNo(oportunidadId: string, puntaje: number, razones: string[]): Promise<Resultado> {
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
  if (error) return { ok: false, error: "No se pudo guardar." };
  await db.from("evento_metrica").insert({ tipo: "sugerencia_descartada" });
  return { ok: true };
}

/** Deshacer un «Ahora no» ya guardado: la sugerencia vuelve a estar disponible. */
export async function deshacerAhoraNo(oportunidadId: string): Promise<Resultado> {
  const db = await crearClienteServidor();
  const user = await usuarioActual(db);
  const { error } = await db.from("sugerencia").delete().eq("perfil_id", user.id).eq("oportunidad_id", oportunidadId);
  if (error) return { ok: false, error: "No se pudo deshacer." };
  return { ok: true };
}
