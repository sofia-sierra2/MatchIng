import { createClient } from "@supabase/supabase-js";

/** Cliente con la llave de servicio. Solo en el servidor y solo para funciones que lo exigen. */
export function crearClienteServicio() {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
