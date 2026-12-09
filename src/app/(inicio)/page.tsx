import Link from "next/link";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { crearClienteServidor } from "@/lib/supabase/server";
import { MODALIDADES, formatearFecha, hoy, listarOportunidades, listarPerfiles, obtenerPerfil, usuarioActual, type Oportunidad } from "@/lib/datos";
import { sugerirOportunidades, sugerirPersonas } from "@/lib/match";
import { progresoPerfil } from "@/lib/progreso";
import { PilaDescubrir } from "../descubrir/pila";
import type { Tarjeta } from "../descubrir/tipos";

import { COOKIE_ONBOARDING } from "@/lib/onboarding";
import { INICIO, rolActual } from "@/lib/roles";

function meta(op: Oportunidad) {
  return [MODALIDADES[op.modalidad], `Cierra ${formatearFecha(op.fechaCierre)}`, op.cupos ? `${op.cupos} cupos` : null]
    .filter(Boolean)
    .join(" · ");
}

function requisitos(op: Oportunidad) {
  const r = [...op.habilidades];
  if (op.semestreMin) r.push(`Desde ${op.semestreMin}.º semestre`);
  if (op.programaObjetivo) r.push(op.programaObjetivo);
  return r;
}

export default async function Descubrir() {
  const db = await crearClienteServidor();
  const user = await usuarioActual(db);
  // Descubrir es para estudiantes; la administración empieza en su panel.
  if ((await rolActual(db, user.id)).rol === "admin") redirect(INICIO.admin);
  if (!(await cookies()).get(COOKIE_ONBOARDING)) redirect("/bienvenida");

  const [perfil, oportunidades, descartadas, misSolicitudes, contacto] = await Promise.all([
    obtenerPerfil(db, user.id),
    listarOportunidades(db),
    db.from("sugerencia").select("oportunidad_id").eq("estado", "descartada"),
    db.from("solicitud").select("oportunidad_id").eq("solicitante", user.id),
    db.from("contacto").select("correo").eq("perfil_id", user.id).maybeSingle(),
  ]);
  if (!perfil) redirect("/registro");

  const yaSolicitadas = new Set((misSolicitudes.data ?? []).map((s) => s.oportunidad_id));
  const deOportunidades: Tarjeta[] = sugerirOportunidades(perfil, oportunidades, {
    hoy: hoy(),
    descartadas: (descartadas.data ?? []).map((d) => d.oportunidad_id),
    // Un perfil recién creado puede no superar el puntaje mínimo en nada: mostramos igual
    // las más cercanas para que Descubrir nunca quede vacío si hay oportunidades abiertas.
    respaldo: 8,
  })
    .filter(({ item }) => !yaSolicitadas.has(item.id))
    .map(({ item, resultado }) => ({
      clave: item.id,
      tipo: item.tipo,
      oportunidadId: item.id,
      titulo: item.titulo,
      meta: meta(item),
      razones: resultado.razones,
      requisitos: requisitos(item),
      puntaje: resultado.puntaje,
      href: `/oportunidades/${item.id}`,
      pideHojaVida: item.pideHojaVida,
    }));

  // Personas para hacer equipo: sugeridas para tus publicaciones abiertas.
  const misAbiertas = oportunidades.filter((o) => o.creador === user.id && o.estado === "abierta");
  const dePersonas = new Map<string, Tarjeta>();
  if (misAbiertas.length > 0) {
    const [perfiles, { data: recibidas }] = await Promise.all([
      listarPerfiles(db),
      db.from("solicitud").select("solicitante, oportunidad_id").in("oportunidad_id", misAbiertas.map((o) => o.id)),
    ]);
    const postulados = new Set((recibidas ?? []).map((s) => `${s.oportunidad_id}:${s.solicitante}`));
    for (const op of misAbiertas) {
      for (const { item, resultado } of sugerirPersonas(op, perfiles).slice(0, 6)) {
        if (postulados.has(`${op.id}:${item.id}`)) continue;
        const previa = dePersonas.get(item.id);
        if (previa && previa.puntaje >= resultado.puntaje) continue;
        dePersonas.set(item.id, {
          clave: `${op.id}:${item.id}`,
          tipo: "persona",
          oportunidadId: op.id,
          titulo: item.nombre,
          meta: `${item.programa} · ${item.semestre}.º semestre`,
          razones: resultado.razones,
          requisitos: item.habilidades,
          puntaje: resultado.puntaje,
          href: `/oportunidades/${op.id}#personas`,
          paraPublicacion: op.titulo,
        });
      }
    }
  }

  const tarjetas = [...deOportunidades, ...dePersonas.values()].sort((a, b) => b.puntaje - a.puntaje);
  const progreso = progresoPerfil(perfil);

  return (
    <>
      {progreso.porcentaje < 100 && (
        <Link
          href="/perfil"
          className="presionable mx-auto mb-4 flex max-w-md items-center gap-3 rounded-2xl border border-amarillo bg-amarillo-50 px-4 py-3 text-sm"
        >
          <span className="font-mono font-semibold">{progreso.porcentaje} %</span>
          <span className="flex-1">Completa tu perfil para mejores coincidencias</span>
          <span aria-hidden="true">→</span>
        </Link>
      )}
      <PilaDescubrir
        tarjetas={tarjetas}
        postulante={{ nombre: perfil.nombre, correo: contacto.data?.correo ?? user.email ?? "", semestre: perfil.semestre }}
      />
    </>
  );
}
