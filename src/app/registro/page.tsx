import Link from "next/link";
import { crearClienteServidor } from "@/lib/supabase/server";
import { PROGRAMAS, usuarioActual } from "@/lib/datos";
import { estiloBoton, estiloCampo } from "@/components/ui";
import { completarRegistro } from "./acciones";

export default async function Registro() {
  const db = await crearClienteServidor();
  const user = await usuarioActual(db);
  const { data: aviso } = await db
    .from("aviso_privacidad")
    .select("version, estado")
    .order("creado", { ascending: false })
    .limit(1)
    .maybeSingle();

  return (
    <form action={completarRegistro} className="mx-auto max-w-md space-y-4 rounded-3xl border border-linea bg-white p-8 shadow-[0_20px_50px_-24px_rgba(34,29,82,.35)]">
      <h1 className="text-xl font-bold">Crea tu perfil</h1>
      <p className="text-sm text-gris">Entraste como <strong>{user.email}</strong>.</p>

      <label className="block space-y-1">
        <span className="text-sm font-medium">Nombre</span>
        <input name="nombre" required minLength={2} maxLength={80} autoComplete="name" className={estiloCampo} />
      </label>
      <label className="block space-y-1">
        <span className="text-sm font-medium">Programa</span>
        <select name="programa" required className={estiloCampo}>
          {PROGRAMAS.map((p) => <option key={p}>{p}</option>)}
        </select>
      </label>
      <label className="block space-y-1">
        <span className="text-sm font-medium">Semestre</span>
        <input name="semestre" type="number" min={1} max={12} required className={estiloCampo} />
      </label>

      {aviso?.estado === "borrador" && (
        <p className="rounded-xl border border-amarillo bg-amarillo-50 p-3 text-xs font-semibold text-tinta">
          BORRADOR, pendiente de concepto de la Dirección Jurídica.
        </p>
      )}
      <input type="hidden" name="aviso_version" value={aviso?.version ?? ""} />
      <label className="flex items-start gap-2 text-sm">
        <input type="checkbox" name="acepto" value="si" required className="mt-0.5 size-5 shrink-0 accent-[var(--morado)]" />
        <span>
          Leí y acepto el <Link href="/aviso" target="_blank" className="font-medium text-morado underline">aviso de privacidad</Link>{" "}
          (versión {aviso?.version ?? "sin cargar"}). Tu correo solo se muestra si ambas partes aceptan una conexión.
        </span>
      </label>
      <button className={`${estiloBoton} w-full`}>Crear perfil</button>
    </form>
  );
}
