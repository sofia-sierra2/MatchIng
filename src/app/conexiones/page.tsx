import Link from "next/link";
import { crearClienteServidor } from "@/lib/supabase/server";
import { usuarioActual, type Tipo } from "@/lib/datos";
import { EncabezadoPagina, EstadoVacio, estiloBoton, estiloBotonSecundario } from "@/components/ui";
import { EstadoSolicitud, type EstadoSol } from "@/components/estado-solicitud";
import { DistintivoTipo } from "@/components/tipos";
import { responderSolicitud } from "../oportunidades/acciones";
import { Candidatos } from "./candidatos";
import { LineaTiempo } from "@/components/historial";
import { historialDeSolicitudes } from "@/lib/historial";
import { rolActual } from "@/lib/roles";

type Fila = {
  id: string;
  estado: EstadoSol;
  mensaje: string | null;
  solicitante: string;
  oportunidad_id: string;
  oportunidad: { titulo: string; tipo: Tipo; creador: string; autor: { nombre: string } | null } | null;
  perfil: { nombre: string; programa: string; semestre: number } | null;
};

const VISTAS = [
  { valor: "recibidas", etiqueta: "Recibidas" },
  { valor: "enviadas", etiqueta: "Enviadas" },
  { valor: "aceptadas", etiqueta: "Aceptadas" },
] as const;
type Vista = (typeof VISTAS)[number]["valor"];

export default async function Conexiones({ searchParams }: { searchParams: Promise<{ vista?: string }> }) {
  const { vista: v } = await searchParams;
  const db = await crearClienteServidor();
  const user = await usuarioActual(db);
  const { rol } = await rolActual(db, user.id);

  const select =
    "id, estado, mensaje, solicitante, oportunidad_id, oportunidad!inner(titulo, tipo, creador, autor:perfil!oportunidad_creador_fkey(nombre)), perfil:perfil!solicitud_solicitante_fkey(nombre, programa, semestre)";
  const [enviadasR, recibidasR, contactosR] = await Promise.all([
    db.from("solicitud").select(select).eq("solicitante", user.id).order("actualizada", { ascending: false }),
    db.from("solicitud").select(select).eq("oportunidad.creador", user.id).order("actualizada", { ascending: false }),
    db.from("contacto").select("perfil_id, correo"),
  ]);
  const enviadas = (enviadasR.data ?? []) as unknown as Fila[];
  const recibidas = (recibidasR.data ?? []) as unknown as Fila[];
  const correo = new Map((contactosR.data ?? []).map((c) => [c.perfil_id, c.correo]));

  const pendientesRecibidas = recibidas.filter((s) => s.estado === "pendiente");
  const aceptadas = [
    ...recibidas.filter((s) => s.estado === "aceptada").map((s) => ({ s, otro: s.solicitante, nombre: s.perfil?.nombre ?? "Perfil oculto" })),
    ...enviadas.filter((s) => s.estado === "aceptada").map((s) => ({ s, otro: s.oportunidad!.creador, nombre: s.oportunidad?.autor?.nombre ?? "Creador" })),
  ];
  const cuenta: Record<Vista, number> = { recibidas: pendientesRecibidas.length, enviadas: enviadas.length, aceptadas: aceptadas.length };

  // Cada rol ve solo lo que le sirve: el estudiante sin permiso no recibe postulaciones
  // (salvo que haya publicado antes de perderlo) y la administración no se postula.
  const vistas = VISTAS.filter((x) =>
    x.valor === "recibidas" ? rol !== "estudiante" || recibidas.length > 0 : x.valor === "enviadas" ? rol !== "admin" : true,
  );
  const vista: Vista = vistas.some((x) => x.valor === v) ? (v as Vista) : vistas[0].valor;
  const historial = await historialDeSolicitudes(db, [...recibidas, ...enviadas].map((s) => s.id));
  const titulo = rol === "estudiante" ? "Mis postulaciones" : rol === "admin" ? "Postulaciones recibidas" : "Postulaciones y conexiones";
  const descripcion =
    rol === "estudiante"
      ? "Las convocatorias a las que te postulaste y en qué van. Cuando te acepten, verás el correo de quien publicó."
      : "Postulaciones que recibiste y enviaste. Quien publica ve los datos de contacto de cada postulación.";

  return (
    <div>
      <EncabezadoPagina titulo={titulo} descripcion={descripcion} />

      <nav aria-label="Vistas" className="mb-5 inline-flex rounded-xl border border-linea bg-white p-1">
        {vistas.map((x) => (
          <Link
            key={x.valor}
            href={`/conexiones?vista=${x.valor}`}
            aria-current={vista === x.valor ? "page" : undefined}
            className={`presionable rounded-lg px-3.5 py-1.5 text-sm font-medium transition-colors duration-150 ${vista === x.valor ? "bg-tinta text-white" : "text-gris hover:text-tinta"}`}
          >
            {x.etiqueta} <span className="font-mono text-xs opacity-70">{cuenta[x.valor]}</span>
          </Link>
        ))}
      </nav>

      {vista === "recibidas" && (
        pendientesRecibidas.length === 0 ? (
          <EstadoVacio titulo="No tienes postulaciones pendientes" texto="Cuando alguien se postule a tus publicaciones, aparecerá aquí."
            accion={<Link href="/oportunidades/nueva" className={estiloBoton}>Crear oportunidad</Link>} />
        ) : (
          <ul className="space-y-3">
            {pendientesRecibidas.map((s) => (
              <li key={s.id} className="aparecer rounded-2xl border border-linea bg-white p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold">{s.perfil?.nombre ?? "Perfil oculto"}</p>
                    {s.perfil && <p className="text-xs text-gris">{s.perfil.programa} · {s.perfil.semestre}.º semestre</p>}
                    <p className="mt-1 text-sm">se postuló a <Link href={`/oportunidades/${s.oportunidad_id}`} className="font-medium text-morado hover:underline">{s.oportunidad?.titulo}</Link></p>
                  </div>
                  <div className="flex gap-2">
                    <form action={responderSolicitud.bind(null, s.id, s.oportunidad_id, "rechazada")}><button className={estiloBotonSecundario}>Rechazar</button></form>
                    <form action={responderSolicitud.bind(null, s.id, s.oportunidad_id, "aceptada")}><button className={estiloBoton}>Aceptar</button></form>
                  </div>
                </div>
                {s.mensaje && <p className="mt-3 rounded-xl bg-morado-50/60 px-3 py-2 text-sm">“{s.mensaje}”</p>}
                <Link href={`/oportunidades/${s.oportunidad_id}`} className="mt-2 inline-block text-sm font-medium text-morado hover:underline">Ver postulación completa y contacto</Link>
                <LineaTiempo eventos={historial.get(s.id) ?? []} />
              </li>
            ))}
          </ul>
        )
      )}

      {vista === "enviadas" && (
        enviadas.length === 0 ? (
          <EstadoVacio titulo="Aún no te has postulado" texto="Desliza a la derecha en Descubrir cuando algo te interese."
            accion={<Link href="/" className={estiloBoton}>Ir a Descubrir</Link>} />
        ) : (
          <ul className="space-y-3">
            {enviadas.map((s) => (
              <li key={s.id} className="flex flex-wrap items-start justify-between gap-3 rounded-2xl border border-linea bg-white p-4">
                <div className="min-w-0">
                  {s.oportunidad && <DistintivoTipo tipo={s.oportunidad.tipo} />}
                  <Link href={`/oportunidades/${s.oportunidad_id}`} className="mt-1 block font-medium hover:text-morado">{s.oportunidad?.titulo}</Link>
                  <LineaTiempo eventos={historial.get(s.id) ?? []} />
                </div>
                <div className="flex items-center gap-2">
                  <EstadoSolicitud estado={s.estado} />
                  {s.estado === "pendiente" && (
                    <form action={responderSolicitud.bind(null, s.id, s.oportunidad_id, "cancelada")}><button className={estiloBotonSecundario}>Cancelar</button></form>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )
      )}

      {vista === "aceptadas" && (
        aceptadas.length === 0 ? (
          <EstadoVacio titulo="Aún no tienes conexiones" texto="Cuando una postulación sea aceptada, verás aquí el correo de la otra persona." />
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2">
            {aceptadas.map(({ s, otro, nombre }) => (
              <li key={s.id} className="rounded-2xl border border-linea bg-white p-4">
                <p className="font-semibold">{nombre}</p>
                <p className="text-xs text-gris">por <Link href={`/oportunidades/${s.oportunidad_id}`} className="hover:underline">{s.oportunidad?.titulo}</Link></p>
                {correo.get(otro) ? (
                  <a href={`mailto:${correo.get(otro)}`} className="mt-3 inline-block rounded-lg bg-morado-50 px-2.5 py-1 text-sm font-medium text-morado-oscuro hover:underline">{correo.get(otro)}</a>
                ) : (
                  <p className="mt-3 text-xs text-gris">Contacto no disponible</p>
                )}
              </li>
            ))}
          </ul>
        )
      )}

      <Candidatos />
    </div>
  );
}
