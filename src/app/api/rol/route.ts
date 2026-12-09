import { NextResponse } from "next/server";
import { crearClienteServidor } from "@/lib/supabase/server";
import { huellaRol, rolActual } from "@/lib/roles";

export const dynamic = "force-dynamic";

/** Rol actual de quien consulta. Lo usa el vigilante del menú para notar cambios sin recargar. */
export async function GET() {
  const db = await crearClienteServidor();
  const {
    data: { user },
  } = await db.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sin sesión" }, { status: 401 });
  const info = await rolActual(db, user.id);
  return NextResponse.json({ rol: info.rol, huella: huellaRol(info) }, { headers: { "Cache-Control": "no-store" } });
}
