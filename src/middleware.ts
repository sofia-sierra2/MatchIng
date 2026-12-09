import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

const RUTAS_PUBLICAS = ["/entrar", "/aviso", "/auth"];
// Con sesión pero sin perfil (primer ingreso) solo se puede completar el registro.
const RUTAS_SIN_PERFIL = ["/registro", "/aviso", "/auth"];

export async function middleware(request: NextRequest) {
  let response = NextResponse.next({ request });
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (lista) => {
          lista.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          lista.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        },
      },
    },
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();
  const ruta = request.nextUrl.pathname;
  const redirigir = (pathname: string) => {
    const url = request.nextUrl.clone();
    url.pathname = pathname;
    url.search = "";
    const r = NextResponse.redirect(url);
    response.cookies.getAll().forEach((c) => r.cookies.set(c));
    return r;
  };

  if (!user) {
    return RUTAS_PUBLICAS.some((r) => ruta.startsWith(r)) ? response : redirigir("/entrar");
  }

  const { data: perfil } = await supabase.from("perfil").select("id").eq("id", user.id).maybeSingle();
  if (!perfil) {
    return RUTAS_SIN_PERFIL.some((r) => ruta.startsWith(r)) ? response : redirigir("/registro");
  }
  if (ruta.startsWith("/entrar") || ruta.startsWith("/registro")) return redirigir("/");
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
