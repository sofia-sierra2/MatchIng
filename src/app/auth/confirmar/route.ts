import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { crearClienteServidor } from "@/lib/supabase/server";

/** Destino del enlace del correo: crea la sesión en el servidor con el token_hash. */
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const tokenHash = searchParams.get("token_hash");
  const type = (searchParams.get("type") ?? "email") as EmailOtpType;

  const destino = request.nextUrl.clone();
  destino.search = "";
  if (tokenHash) {
    const db = await crearClienteServidor();
    const { error } = await db.auth.verifyOtp({ token_hash: tokenHash, type });
    if (!error) {
      destino.pathname = "/";
      return NextResponse.redirect(destino);
    }
  }
  destino.pathname = "/entrar";
  destino.searchParams.set("error", "enlace");
  return NextResponse.redirect(destino);
}
