"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { avisoCambioRol, type Rol } from "@/lib/roles";

const CADA_MS = 30_000;

/**
 * El menú vive en el layout raíz, que Next.js no vuelve a dibujar al pasar de una página a otra.
 * Este componente pregunta el rol (/api/rol) al navegar, al volver a la pestaña y cada 30 s;
 * si cambió, refresca la interfaz (menú incluido) y muestra un aviso.
 */
export function VigilanteRol({ rol, huella }: { rol: Rol; huella: string }) {
  const router = useRouter();
  const ruta = usePathname();
  const actual = useRef({ rol, huella });
  const [aviso, setAviso] = useState<string | null>(null);

  // Cuando el servidor ya dibujó el rol nuevo, esa es la referencia.
  useEffect(() => {
    actual.current = { rol, huella };
  }, [rol, huella]);

  useEffect(() => {
    let vivo = true;
    async function revisar() {
      if (document.visibilityState !== "visible") return;
      try {
        const r = await fetch("/api/rol", { cache: "no-store" });
        if (!r.ok || !vivo) return;
        const nuevo = (await r.json()) as { rol: Rol; huella: string };
        if (nuevo.huella === actual.current.huella) return;
        setAviso(avisoCambioRol(actual.current.rol, nuevo.rol));
        actual.current = nuevo;
        router.refresh();
      } catch {
        // Sin conexión: se vuelve a intentar en la próxima revisión.
      }
    }
    revisar();
    const intervalo = window.setInterval(revisar, CADA_MS);
    document.addEventListener("visibilitychange", revisar);
    return () => {
      vivo = false;
      window.clearInterval(intervalo);
      document.removeEventListener("visibilitychange", revisar);
    };
  }, [ruta, router]);

  if (!aviso) return null;
  return (
    <div
      role="status"
      className="aparecer fixed inset-x-4 bottom-24 z-40 mx-auto flex max-w-md items-start gap-3 rounded-2xl border border-amarillo bg-amarillo-50 px-4 py-3 text-sm text-tinta shadow-[0_10px_30px_-12px_rgba(20,33,61,.45)] lg:bottom-6 lg:left-auto lg:right-6 lg:mx-0"
    >
      <p className="flex-1">{aviso}</p>
      <button onClick={() => setAviso(null)} className="presionable shrink-0 font-semibold text-gris hover:text-tinta" aria-label="Cerrar aviso">
        ✕
      </button>
    </div>
  );
}
