import { entrarComoPrueba } from "./acciones";
import { FormularioEntrar } from "./formulario";
import { estiloBoton, estiloBotonSecundario } from "@/components/ui";
import { Logo } from "@/components/navegacion";
import { IconoNodos } from "@/components/iconos";
import { modoDemo, sitioDemo } from "@/lib/acceso";
import { usuariosDePrueba } from "@/lib/usuarios-prueba";

const ERRORES: Record<string, string> = {
  enlace: "El enlace no es válido o ya venció. Pide uno nuevo.",
};

export default async function Entrar({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  const demo = modoDemo();
  const enNube = sitioDemo();
  const usuarios = usuariosDePrueba(enNube);

  return (
    <div className="mx-auto mt-6 max-w-md rounded-3xl border border-linea bg-white p-8 text-center shadow-[0_20px_50px_-24px_rgba(34,29,82,.35)]">
      <span className="mx-auto mb-5 grid size-14 place-items-center rounded-2xl bg-morado text-white"><IconoNodos tam={30} /></span>
      <h1 className="text-[26px] leading-none"><Logo /></h1>
      <p className="mt-3 text-[15px] text-gris">
        Encuentra compañeros, proyectos, semilleros y oportunidades en Ingeniería Javeriana.
      </p>
      {error && ERRORES[error] && (
        <p role="alert" className="mt-4 rounded-xl border border-[#f3c7c2] bg-[#fef6f5] p-3 text-sm text-peligro">{ERRORES[error]}</p>
      )}

      {enNube ? (
        <SitioDemo usuarios={usuarios} />
      ) : (
        <>
          <FormularioEntrar />

          <p className="mt-4 text-xs text-gris">
            Sin contraseñas: te enviamos un enlace de un solo uso que vence en 15 minutos.
          </p>

          {demo && (
            <div className="mt-6 border-t border-dashed border-linea pt-6">
              <p className="rounded-xl bg-morado-50 p-3 text-left text-xs text-tinta">
                Modo demo (DEMO_MODE=true, solo en local): entra con un usuario de prueba. Todos los datos son inventados.
              </p>
              <form action={entrarComoPrueba} className="mt-3 flex flex-col gap-3">
                <button name="usuario" value="demo" className={`${estiloBoton} w-full`}>
                  Entrar como Valentina (estudiante de prueba)
                </button>
                <button name="usuario" value="admin" className={`${estiloBotonSecundario} w-full`}>
                  Entrar como administrador de prueba
                </button>
              </form>
            </div>
          )}
        </>
      )}
    </div>
  );
}

/** Sitio de demostración en la nube: solo cuentas inventadas, sin correo. */
function SitioDemo({ usuarios }: { usuarios: ReturnType<typeof usuariosDePrueba> }) {
  const [principal, ...resto] = usuarios;
  return (
    <div className="mt-6 text-left">
      <p className="rounded-xl bg-morado-50 p-3 text-xs text-tinta">
        <strong>Sitio de demostración.</strong> Todas las personas, oportunidades y postulaciones son inventadas. Elige una
        cuenta de prueba para entrar; no escribas datos reales. Para probar entre dos personas, entra con una cuenta en el
        computador y con otra en el celular.
      </p>
      <form action={entrarComoPrueba} className="mt-4 flex flex-col gap-2.5">
        <button name="usuario" value={principal.clave} className={`${estiloBoton} w-full`}>
          Entrar como {principal.nombre}
        </button>
        {resto.map((u) => (
          <button key={u.clave} name="usuario" value={u.clave} className={`${estiloBotonSecundario} w-full flex-col !items-start gap-0 text-left`}>
            <span>{u.nombre}</span>
            <span className="text-xs font-normal text-gris">{u.detalle}</span>
          </button>
        ))}
      </form>
      <p className="mt-4 text-center text-xs text-gris">
        El ingreso con correo @javeriana.edu.co está apagado hasta que la Dirección Jurídica defina el tratamiento de datos.
      </p>
    </div>
  );
}
