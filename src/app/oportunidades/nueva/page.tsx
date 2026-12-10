import Link from "next/link";
import { crearClienteServidor } from "@/lib/supabase/server";
import { listarEtiquetas, tiposPublicables, usuarioActual } from "@/lib/datos";
import { EncabezadoPagina, EstadoVacio, estiloBoton, estiloBotonSecundario } from "@/components/ui";
import { FormularioOportunidad } from "./formulario";

export default async function NuevaOportunidad() {
  const db = await crearClienteServidor();
  const user = await usuarioActual(db);
  const [etiquetas, permiso] = await Promise.all([listarEtiquetas(db), tiposPublicables(db, user.id)]);

  if (permiso.tipos.length === 0) {
    return (
      <div className="mx-auto max-w-xl pt-6">
        <EstadoVacio
          titulo="Publicar es solo para personas autorizadas"
          texto="Los semilleros, proyectos, grupos y aliados publican con autorización de la Facultad. Si lideras uno, pide acceso y te respondemos."
          accion={
            <div className="flex flex-wrap justify-center gap-2">
              <Link href="/proponer?tipo=publicar" className={estiloBoton}>Pedir autorización</Link>
              <Link href="/proponer?tipo=tema" className={estiloBotonSecundario}>Proponer un tema o idea</Link>
            </div>
          }
        />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <EncabezadoPagina
        titulo="Crear oportunidad"
        descripcion={`Publicas${permiso.organizacion ? ` como ${permiso.organizacion}` : permiso.admin ? " como administrador" : ""}. Entre más completa, mejores postulaciones recibes.`}
      />
      <FormularioOportunidad tipos={permiso.tipos} etiquetas={etiquetas} admin={permiso.admin} />
    </div>
  );
}
