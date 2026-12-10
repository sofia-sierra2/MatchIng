import Link from "next/link";
import { crearClienteServidor } from "@/lib/supabase/server";
import { actividadReciente, formatearMomento, textoEventoPermiso, textoEventoSolicitud } from "@/lib/historial";
import { Seccion } from "@/components/ui";
import { IconoEscudo, IconoNodos } from "@/components/iconos";

export default async function Actividad() {
  const db = await crearClienteServidor();
  const actividad = await actividadReciente(db, 80);

  return (
    <Seccion titulo="Historial de cambios">
      <p className="mb-4 text-sm text-gris">
        Cada cambio de una postulación y cada permiso dado o quitado queda registrado por la base de datos, con quién lo hizo y cuándo.
        Nadie puede editar este historial. «El sistema» son los datos de prueba o cambios hechos directamente en la base de datos (Supabase Studio).
      </p>
      {actividad.length === 0 && <p className="text-sm text-gris">Todavía no hay cambios.</p>}
      <ol className="relative space-y-4 border-l border-linea pl-5">
        {actividad.map((a) => (
          <li key={a.clave} className="relative text-sm">
            <span className={`absolute -left-[31px] grid size-5 place-items-center rounded-full ${a.clase === "permiso" ? "bg-tinta text-white" : "bg-morado-50 text-morado"}`}>
              {a.clase === "permiso" ? <IconoEscudo tam={12} /> : <IconoNodos tam={12} />}
            </span>
            {a.clase === "permiso" ? (
              <p><strong className="font-medium">{a.evento.persona ?? "Perfil oculto"}</strong>: {textoEventoPermiso(a.evento)}</p>
            ) : (
              <p>
                {textoEventoSolicitud(a.evento)} en{" "}
                <Link href={`/oportunidades/${a.evento.oportunidadId}`} className="font-medium text-morado hover:underline">{a.evento.oportunidad}</Link>
              </p>
            )}
            <p className="text-xs text-gris">{formatearMomento(a.fecha)}</p>
          </li>
        ))}
      </ol>
    </Seccion>
  );
}
