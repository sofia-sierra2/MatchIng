import { crearClienteServidor } from "@/lib/supabase/server";
import { usuarioActual } from "@/lib/datos";
import { Bienvenida } from "./bienvenida";

export default async function PaginaBienvenida() {
  const db = await crearClienteServidor();
  const user = await usuarioActual(db);
  const { data: aviso } = await db
    .from("aviso_privacidad")
    .select("version, estado")
    .order("creado", { ascending: false })
    .limit(1)
    .maybeSingle();
  const { count } = await db
    .from("consentimiento")
    .select("id", { count: "exact", head: true })
    .eq("usuario_id", user.id)
    .eq("aviso_version", aviso?.version ?? "")
    .is("revocado_en", null);

  return <Bienvenida versionAviso={aviso?.version ?? ""} requiereConsentimiento={(count ?? 0) === 0} />;
}
