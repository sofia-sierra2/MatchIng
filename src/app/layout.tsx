import type { Metadata, Viewport } from "next";
import "@fontsource/ibm-plex-sans/latin-400.css";
import "@fontsource/ibm-plex-sans/latin-500.css";
import "@fontsource/ibm-plex-sans/latin-600.css";
import "@fontsource/ibm-plex-sans/latin-700.css";
import "@fontsource/ibm-plex-mono/latin-500.css";
import "./globals.css";
import { crearClienteServidor } from "@/lib/supabase/server";
import { Navegacion } from "@/components/navegacion";
import { salir } from "./entrar/acciones";
import { modoDemo, sitioDemo } from "@/lib/acceso";
import { ROLES, enlacesPara, etiquetaRol, huellaRol, rolActual } from "@/lib/roles";
import { VigilanteRol } from "@/components/vigilante-rol";

export const metadata: Metadata = {
  title: "MatchIng",
  description: "Conecta con compañeros, proyectos, semilleros y oportunidades de Ingeniería Javeriana.",
};

export const viewport: Viewport = { themeColor: "#ffffff", width: "device-width", initialScale: 1 };

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const db = await crearClienteServidor();
  const {
    data: { user },
  } = await db.auth.getUser();
  // Sin perfil (primer ingreso, en /registro) todavía no se muestra la navegación.
  const { data: perfil } = user ? await db.from("perfil").select("id").eq("id", user.id).maybeSingle() : { data: null };
  // Cada rol tiene su propio menú (ver src/lib/roles.ts).
  const info = user && perfil ? await rolActual(db, user.id) : null;
  const demo = modoDemo();
  const alto = demo ? "min-h-[calc(100dvh-28px)]" : "min-h-dvh";

  return (
    <html lang="es">
      <body className="min-h-dvh antialiased">
        <a href="#contenido" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-lg focus:bg-amarillo focus:px-3 focus:py-2 focus:text-tinta">
          Saltar al contenido
        </a>
        {demo && (
          <div className="bg-tinta px-4 py-1.5 text-center text-xs text-white lg:pl-60">
            {sitioDemo()
              ? "Sitio de demostración: todos los datos son inventados. No ingreses datos reales."
              : "Modo demo local con usuarios de prueba. No ingreses datos reales."}
          </div>
        )}
        {info ? (
          <>
            <Navegacion
              salir={salir}
              enlaces={enlacesPara(info.rol)}
              rol={info.rol}
              nombreRol={ROLES[info.rol].corto}
              detalleRol={etiquetaRol(info)}
            />
            <VigilanteRol rol={info.rol} huella={huellaRol(info)} />
            <main id="contenido" className={`fondo-plano ${alto} pb-28 lg:pb-12 lg:pl-60`}>
              <div className="mx-auto max-w-5xl px-4 pt-6 sm:px-6 lg:pt-10">{children}</div>
            </main>
          </>
        ) : (
          <main id="contenido" className={`fondo-plano ${alto} px-4 py-10`}>{children}</main>
        )}
      </body>
    </html>
  );
}
