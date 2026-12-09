import { notFound } from "next/navigation";
import { crearClienteServidor } from "@/lib/supabase/server";
import { usuarioActual } from "@/lib/datos";
import { ROLES, rolActual } from "@/lib/roles";
import { PestanasAdmin } from "./pestanas";

/** Todo /admin es solo para la administración general. La base de datos lo vuelve a comprobar en cada consulta. */
export default async function LayoutAdmin({ children }: { children: React.ReactNode }) {
  const db = await crearClienteServidor();
  const user = await usuarioActual(db);
  const info = await rolActual(db, user.id);
  if (info.rol !== "admin") notFound();

  return (
    <div className="space-y-6">
      <header>
        <p className="text-xs font-semibold uppercase tracking-wider text-gris">{ROLES.admin.nombre}</p>
        <h1 className="text-2xl font-bold tracking-tight text-tinta">{info.cargo}</h1>
        <p className="mt-1 text-sm text-gris">Decides quién publica, lees lo que proponen los estudiantes y supervisas las convocatorias.</p>
      </header>
      <PestanasAdmin />
      {children}
    </div>
  );
}
