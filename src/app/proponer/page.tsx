import { redirect } from "next/navigation";
import { crearClienteServidor } from "@/lib/supabase/server";
import { rolActual } from "@/lib/roles";
import { formatearFecha, usuarioActual } from "@/lib/datos";
import { ESTADOS_PROPUESTA, TIPOS_PROPUESTA, type TipoPropuesta } from "@/lib/propuestas";
import { EncabezadoPagina, Seccion } from "@/components/ui";
import { FormularioPropuesta } from "./formulario";

export default async function Proponer({ searchParams }: { searchParams: Promise<{ tipo?: string }> }) {
  const { tipo } = await searchParams;
  const db = await crearClienteServidor();
  const user = await usuarioActual(db);
  // La administración no propone: recibe y responde las propuestas.
  if ((await rolActual(db, user.id)).rol === "admin") redirect("/admin/propuestas");
  const { data: mias } = await db
    .from("propuesta")
    .select("id, tipo, titulo, estado, creada")
    .eq("autor", user.id)
    .order("creada", { ascending: false });

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <EncabezadoPagina
        titulo="Proponer a la Facultad"
        descripcion="¿Un tema que te gustaría que existiera, una idea de proyecto o algo que quieras decir? Lo lee el equipo de MatchIng con la Facultad."
      />
      <FormularioPropuesta tipoInicial={tipo && tipo in TIPOS_PROPUESTA ? (tipo as TipoPropuesta) : "tema"} />
      {mias && mias.length > 0 && (
        <Seccion titulo="Lo que has enviado">
          <ul className="divide-y divide-linea text-sm">
            {mias.map((p) => (
              <li key={p.id} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                <div className="min-w-0">
                  <p className="truncate font-medium">{p.titulo}</p>
                  <p className="text-xs text-gris">{TIPOS_PROPUESTA[p.tipo as TipoPropuesta].etiqueta} · {formatearFecha(p.creada.slice(0, 10))}</p>
                </div>
                <span className="shrink-0 rounded-md bg-morado-50 px-2 py-0.5 text-xs font-medium text-morado-oscuro">
                  {ESTADOS_PROPUESTA[p.estado as keyof typeof ESTADOS_PROPUESTA]}
                </span>
              </li>
            ))}
          </ul>
        </Seccion>
      )}
    </div>
  );
}
