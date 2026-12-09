import { AVISOS } from "@/contenido/avisos";
import { createClient } from "@supabase/supabase-js";

export default async function Aviso() {
  const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);
  const { data: aviso } = await db
    .from("aviso_privacidad")
    .select("version, estado, responsable, texto")
    .order("creado", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (!aviso) return <p>No hay aviso de privacidad cargado.</p>;
  return (
    <article className="mx-auto max-w-2xl rounded-2xl border border-linea bg-white p-6 sm:p-8">
      {aviso.estado === "borrador" && (
        <p className="mb-4 rounded-xl border border-amarillo bg-amarillo-50 p-3 text-sm font-semibold text-tinta">
          BORRADOR, pendiente de concepto de la Dirección Jurídica.
        </p>
      )}
      <h1 className="text-2xl font-bold tracking-tight">Aviso de privacidad</h1>
      <p className="mt-1 font-mono text-xs text-gris">Versión {aviso.version}</p>
      <p className="mt-4 text-sm"><strong>Responsable:</strong> {aviso.responsable}</p>
      <div className="mt-4 space-y-3 whitespace-pre-line text-sm leading-relaxed">{aviso.texto}</div>
      <p className="mt-6 border-t border-linea pt-4 text-sm"><strong>{AVISOS.canalReclamos.titulo}:</strong> {AVISOS.canalReclamos.valor}</p>
    </article>
  );
}
