"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { crearClienteServidor } from "@/lib/supabase/server";
import { usuarioActual, TIPOS, MODALIDADES, hoy, tiposPublicables, type Tipo } from "@/lib/datos";
import { franjasDeBloques, leerBloques } from "@/lib/horario";

const texto = (f: FormData, k: string) => String(f.get(k) ?? "").trim();

export type EstadoFormulario = { ok?: boolean; error?: string };

const MAX_HOJA_VIDA = 5 * 1024 * 1024;

/** Postularse a una oportunidad con datos de contacto, motivo y, si la pide, hoja de vida en PDF. */
export async function postular(oportunidadId: string, _previo: EstadoFormulario, formData: FormData): Promise<EstadoFormulario> {
  const db = await crearClienteServidor();
  const user = await usuarioActual(db);

  const nombre = texto(formData, "nombre_completo");
  const correo = texto(formData, "correo_contacto").toLowerCase();
  const telefono = texto(formData, "telefono").replace(/[^\d+ ]/g, "");
  const semestre = Number(texto(formData, "semestre"));
  const motivo = texto(formData, "motivo");
  if (nombre.length < 3) return { error: "Escribe tu nombre completo." };
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(correo)) return { error: "Revisa el correo de contacto." };
  if (!/^\+?[0-9 ]{7,20}$/.test(telefono)) return { error: "Revisa el teléfono: solo números, entre 7 y 20 dígitos." };
  if (!(semestre >= 1 && semestre <= 12)) return { error: "El semestre debe estar entre 1 y 12." };
  if (motivo.length < 20) return { error: "Cuéntanos en al menos 20 caracteres por qué te interesa." };
  if (motivo.length > 1000) return { error: "El motivo puede tener hasta 1000 caracteres." };

  const { data: op } = await db.from("oportunidad").select("pide_hoja_vida").eq("id", oportunidadId).maybeSingle();
  if (!op) return { error: "Esta oportunidad ya no existe." };

  let hojaVida: string | null = null;
  const archivo = formData.get("hoja_vida");
  if (archivo instanceof File && archivo.size > 0) {
    if (archivo.size > MAX_HOJA_VIDA) return { error: "La hoja de vida puede pesar hasta 5 MB." };
    const bytes = new Uint8Array(await archivo.arrayBuffer());
    if (new TextDecoder().decode(bytes.slice(0, 5)) !== "%PDF-") return { error: "La hoja de vida debe ser un PDF." };
    hojaVida = `${user.id}/${oportunidadId}.pdf`;
    const { error } = await db.storage.from("hojas-de-vida").upload(hojaVida, bytes, { contentType: "application/pdf", upsert: true });
    if (error) return { error: "No pudimos subir la hoja de vida. Intenta de nuevo." };
  } else if (op.pide_hoja_vida) {
    return { error: "Esta oportunidad pide tu hoja de vida en PDF." };
  }

  const { error } = await db.from("solicitud").insert({
    solicitante: user.id,
    oportunidad_id: oportunidadId,
    nombre_completo: nombre,
    correo_contacto: correo,
    telefono,
    semestre,
    mensaje: motivo,
    hoja_vida: hojaVida,
  });
  if (error) {
    if (hojaVida) await db.storage.from("hojas-de-vida").remove([hojaVida]);
    if (error.code === "23505") return { error: "Ya te postulaste a esta oportunidad." };
    if (error.code === "42501") return { error: "Esta convocatoria ya está cerrada." };
    return { error: "No se pudo enviar la postulación. Intenta de nuevo." };
  }
  await db.from("evento_metrica").insert({ tipo: "solicitud_creada" });
  revalidatePath(`/oportunidades/${oportunidadId}`);
  revalidatePath("/conexiones");
  return { ok: true };
}

export async function responderSolicitud(solicitudId: string, oportunidadId: string, estado: "aceptada" | "rechazada" | "cancelada") {
  const db = await crearClienteServidor();
  const { error } = await db.from("solicitud").update({ estado }).eq("id", solicitudId);
  if (error) throw new Error("No se pudo actualizar la solicitud: " + error.message);
  if (estado === "cancelada") {
    const user = await usuarioActual(db);
    await db.storage.from("hojas-de-vida").remove([`${user.id}/${oportunidadId}.pdf`]);
  }
  await db.from("evento_metrica").insert({ tipo: `solicitud_${estado}` });
  revalidatePath(`/oportunidades/${oportunidadId}`);
  revalidatePath("/perfil");
}

export async function cambiarEstadoOportunidad(oportunidadId: string, estado: "abierta" | "cerrada") {
  const db = await crearClienteServidor();
  const { error } = await db.from("oportunidad").update({ estado }).eq("id", oportunidadId);
  if (error) throw new Error(error.message);
  revalidatePath(`/oportunidades/${oportunidadId}`);
}

export async function crearOportunidad(_previo: EstadoFormulario, formData: FormData): Promise<EstadoFormulario> {
  const db = await crearClienteServidor();
  const user = await usuarioActual(db);

  const tipo = texto(formData, "tipo");
  const modalidad = texto(formData, "modalidad");
  if (!(tipo in TIPOS) || !(modalidad in MODALIDADES)) return { error: "Elige el tipo y la modalidad." };
  const { tipos, admin } = await tiposPublicables(db, user.id);
  if (!tipos.includes(tipo as Tipo)) return { error: "No tienes autorización para publicar este tipo de oportunidad." };

  const titulo = texto(formData, "titulo");
  const descripcion = texto(formData, "descripcion");
  const requisitos = texto(formData, "requisitos").split("\n").map((r) => r.replace(/^[-•*]\s*/, "").trim()).filter(Boolean);
  const intereses = formData.getAll("intereses").map(Number);
  const habilidades = formData.getAll("habilidades").map(Number);
  const cupos = Number(texto(formData, "cupos"));
  const inicio = texto(formData, "fecha_inicio");
  const cierre = texto(formData, "fecha_cierre");
  const lugar = texto(formData, "lugar");
  const dirigidaA = texto(formData, "dirigida_a");
  const numero = (k: string) => (texto(formData, k) ? Number(texto(formData, k)) : null);
  const semMin = numero("semestre_min");
  const semMax = numero("semestre_max");

  if (titulo.length < 5 || titulo.length > 120) return { error: "El título debe tener entre 5 y 120 caracteres." };
  if (descripcion.length < 80) return { error: "La descripción es muy corta: explica en al menos 80 caracteres de qué se trata." };
  if (descripcion.length > 4000) return { error: "La descripción puede tener hasta 4000 caracteres." };
  if (requisitos.length === 0) return { error: "Escribe al menos un requisito (uno por línea)." };
  if (requisitos.length > 20) return { error: "Máximo 20 requisitos." };
  if (intereses.length === 0) return { error: "Elige al menos un tema." };
  if (habilidades.length === 0) return { error: "Elige al menos una habilidad necesaria." };
  const horario = leerBloques(formData.getAll("horario_dia").map(String), formData.getAll("horario_inicio").map(String), formData.getAll("horario_fin").map(String));
  if ("error" in horario) return { error: horario.error };
  if (!(cupos >= 1 && cupos <= 500)) return { error: "Indica cuántos cupos hay (de 1 a 500)." };
  if (modalidad !== "virtual" && lugar.length < 3) return { error: "Indica el lugar (salón, edificio o dirección)." };
  if (!inicio || !cierre) return { error: "Indica la fecha de inicio y de cierre de la convocatoria." };
  if (inicio > cierre) return { error: "La fecha de cierre debe ser igual o posterior a la de inicio." };
  if (cierre < hoy()) return { error: "La fecha de cierre ya pasó." };
  if (dirigidaA.length < 10) return { error: "Describe a quién va dirigida (al menos 10 caracteres)." };
  if (semMin && semMax && semMin > semMax) return { error: "El semestre mínimo no puede ser mayor que el máximo." };

  const { data: op, error } = await db
    .from("oportunidad")
    .insert({
      creador: user.id,
      tipo,
      titulo,
      descripcion,
      requisitos,
      modalidad,
      cupos,
      fecha_inicio: inicio,
      fecha_cierre: cierre,
      lugar: modalidad === "virtual" ? null : lugar.slice(0, 200),
      dirigida_a: dirigidaA.slice(0, 300),
      pide_hoja_vida: formData.get("pide_hoja_vida") === "on",
      enlace_externo: admin ? texto(formData, "enlace_externo") || null : null,
      programa_objetivo: texto(formData, "programa_objetivo") || null,
      semestre_min: semMin,
      semestre_max: semMax,
    })
    .select("id")
    .single();
  if (error) return { error: error.code === "42501" ? "No tienes autorización para publicar." : "No se pudo publicar. Revisa los datos." };

  const etiquetas = [
    ...intereses.map((id) => ({ oportunidad_id: op.id, etiqueta_id: id, clase: "interes" })),
    ...habilidades.map((id) => ({ oportunidad_id: op.id, etiqueta_id: id, clase: "habilidad" })),
  ];
  const resultados = await Promise.all([
    db.from("oportunidad_etiqueta").insert(etiquetas),
    db.from("oportunidad_horario").insert(horario.bloques.map((b) => ({ oportunidad_id: op.id, dia: b.dia, hora_inicio: b.inicio, hora_fin: b.fin }))),
    db.from("oportunidad_franja").insert(franjasDeBloques(horario.bloques).map((f) => {
      const [dia, franja] = f.split("-");
      return { oportunidad_id: op.id, dia: Number(dia), franja };
    })),
  ]);
  if (resultados.some((r) => r.error)) {
    await db.from("oportunidad").delete().eq("id", op.id);
    return { error: "No se pudo guardar el horario o las etiquetas. Intenta de nuevo." };
  }

  await db.from("evento_metrica").insert({ tipo: "oportunidad_publicada" });
  redirect(`/oportunidades/${op.id}`);
}
