/**
 * Prueba de punta a punta contra el Supabase local: dos estudiantes entran con el
 * código que llega al buzón local (Mailpit) y se verifica que ninguno pueda leer
 * ni modificar lo del otro al publicar, solicitar, aceptar y eliminar la cuenta.
 *
 * Requiere `npx supabase start` y .env.local. Corre con: npm run test:integracion
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { readFileSync } from "node:fs";

for (const linea of readFileSync(".env.local", "utf8").split("\n")) {
  const m = linea.match(/^\s*([A-Z_]+)\s*=\s*"?([^"]*)"?\s*$/);
  if (m && !process.env[m[1]]) process.env[m[1]] = m[2];
}
const URL_SUPABASE = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const ANON = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const SERVICIO = process.env.SUPABASE_SERVICE_ROLE_KEY!;
const BUZON = "http://127.0.0.1:54324";
if (!/^http:\/\/(127\.0\.0\.1|localhost)[:/]/.test(URL_SUPABASE)) throw new Error("Solo contra Supabase local");

const cliente = () => createClient(URL_SUPABASE, ANON, { auth: { persistSession: false, autoRefreshToken: false } });
const admin = createClient(URL_SUPABASE, SERVICIO, { auth: { persistSession: false } });
const sufijo = Date.now().toString(36);
const correoA = `int-a-${sufijo}@javeriana.edu.co`;
const correoB = `int-b-${sufijo}@javeriana.edu.co`;

async function codigoDelBuzon(correo: string) {
  for (let i = 0; i < 20; i++) {
    const r = await fetch(`${BUZON}/api/v1/search?query=${encodeURIComponent(`to:"${correo}"`)}`);
    const { messages } = (await r.json()) as { messages: { ID: string }[] };
    if (messages.length) {
      const m = (await (await fetch(`${BUZON}/api/v1/message/${messages[0].ID}`)).json()) as { Text: string; HTML: string };
      const codigo = (m.Text || m.HTML).match(/\b(\d{6})\b/)?.[1];
      if (codigo) return { codigo, html: m.HTML };
    }
    await new Promise((ok) => setTimeout(ok, 250));
  }
  throw new Error("No llegó el correo a " + correo);
}

async function entrar(correo: string) {
  const db = cliente();
  const { error } = await db.auth.signInWithOtp({ email: correo, options: { shouldCreateUser: true, emailRedirectTo: "http://127.0.0.1:3000/auth/confirmar" } });
  expect(error).toBeNull();
  const { codigo } = await codigoDelBuzon(correo);
  const { data, error: e2 } = await db.auth.verifyOtp({ email: correo, token: codigo, type: "email" });
  expect(e2).toBeNull();
  return { db, id: data.user!.id };
}

async function registrar(u: { db: SupabaseClient; id: string }, correo: string, nombre: string) {
  expect((await u.db.from("consentimiento").insert({ usuario_id: u.id, aviso_version: "0.2-borrador" })).error).toBeNull();
  expect((await u.db.from("perfil").insert({ id: u.id, nombre, programa: "Ingeniería de Sistemas", semestre: 5 })).error).toBeNull();
  expect((await u.db.from("contacto").insert({ perfil_id: u.id, correo })).error).toBeNull();
}

let A: { db: SupabaseClient; id: string };
let B: { db: SupabaseClient; id: string };
let oportunidadId: string;
let solicitudId: string;

beforeAll(async () => {
  A = await entrar(correoA);
  B = await entrar(correoB);
  await registrar(A, correoA, "Ana Integración");
  await registrar(B, correoB, "Beto Integración");
});

afterAll(async () => {
  for (const u of [A, B]) if (u) await admin.auth.admin.deleteUser(u.id).catch(() => {});
});

describe("ingreso con correo institucional", () => {
  it("rechaza correos de otros dominios desde la base de datos", async () => {
    for (const correo of ["alguien@gmail.com", "x@javeriana.edu.co.evil.com"]) {
      const { error } = await cliente().auth.signInWithOtp({ email: correo });
      expect(error?.status, correo).toBe(403);
      expect(error?.message).toMatch(/javeriana\.edu\.co/);
    }
  });

  it("la API de administración tampoco puede crear un usuario de otro dominio", async () => {
    const { error } = await admin.auth.admin.createUser({ email: `x-${sufijo}@gmail.com`, email_confirm: true });
    expect(error).not.toBeNull();
  });

  it("el correo trae el enlace a /auth/confirmar con token_hash", async () => {
    const { html } = await codigoDelBuzon(correoA);
    expect(html).toContain("http://127.0.0.1:3000/auth/confirmar?token_hash=");
  });

  it("no deja pedir otro enlace para el mismo correo antes de 60 s", async () => {
    const { error } = await cliente().auth.signInWithOtp({ email: correoA });
    expect(error?.status).toBe(429);
  });

  it("el contador de intentos solo lo usa el servidor", async () => {
    const { error } = await B.db.rpc("registrar_intento_acceso", { correo: correoA });
    expect(error?.code).toBe("42501");
    const { data } = await admin.rpc("registrar_intento_acceso", { correo: `limite-${sufijo}@javeriana.edu.co` });
    expect(data).toBe(true);
  });
});

describe("seguridad por fila entre dos usuarios", () => {
  it("publicar: sin autorización nadie publica; autorizada, A publica y B no puede modificar ni borrar", async () => {
    const sinPermiso = await A.db
      .from("oportunidad")
      .insert({ creador: A.id, tipo: "proyecto", titulo: "Proyecto sin permiso", descripcion: "x", modalidad: "virtual" });
    expect(sinPermiso.error?.code).toBe("42501");
    expect((await admin.from("publicador").insert({ perfil_id: A.id, organizacion: "Grupo de integración" })).error).toBeNull();

    const { data, error } = await A.db
      .from("oportunidad")
      .insert({ creador: A.id, tipo: "proyecto", titulo: "Proyecto de integración", descripcion: "x", modalidad: "virtual", pide_hoja_vida: true })
      .select("id")
      .single();
    expect(error).toBeNull();
    oportunidadId = data!.id;

    const publicarComoA = await B.db
      .from("oportunidad")
      .insert({ creador: A.id, tipo: "equipo", titulo: "Suplantación", descripcion: "x", modalidad: "virtual" });
    expect(publicarComoA.error?.code).toBe("42501");

    const editar = await B.db.from("oportunidad").update({ titulo: "Hackeado" }).eq("id", oportunidadId).select();
    expect(editar.data).toEqual([]);
    const borrar = await B.db.from("oportunidad").delete().eq("id", oportunidadId).select();
    expect(borrar.data).toEqual([]);
    const { data: actual } = await A.db.from("oportunidad").select("titulo").eq("id", oportunidadId).single();
    expect(actual!.titulo).toBe("Proyecto de integración");
  });

  it("postular: B sube su hoja de vida y se postula; solo B y A la ven, y B no ve el correo de A", async () => {
    const ruta = `${B.id}/${oportunidadId}.pdf`;
    const pdf = new TextEncoder().encode("%PDF-1.4\n% hoja de vida falsa\n");
    const enCarpetaAjena = await B.db.storage.from("hojas-de-vida").upload(`${A.id}/x.pdf`, pdf, { contentType: "application/pdf" });
    expect(enCarpetaAjena.error).not.toBeNull();
    const noPdf = await B.db.storage.from("hojas-de-vida").upload(`${B.id}/x.txt`, new TextEncoder().encode("hola"), { contentType: "text/plain" });
    expect(noPdf.error).not.toBeNull();
    expect((await B.db.storage.from("hojas-de-vida").upload(ruta, pdf, { contentType: "application/pdf" })).error).toBeNull();

    const postulacion = {
      solicitante: B.id, oportunidad_id: oportunidadId, nombre_completo: "Beto Integración", correo_contacto: correoB,
      telefono: "300 123 4567", semestre: 5, mensaje: "Hola, me interesa mucho el proyecto de integración",
    };
    const sinHoja = await B.db.from("solicitud").insert(postulacion);
    expect(sinHoja.error?.message).toMatch(/pide hoja de vida/);
    const { data, error } = await B.db.from("solicitud").insert({ ...postulacion, hoja_vida: ruta }).select("id").single();
    expect(error).toBeNull();
    solicitudId = data!.id;

    // A, que publicó, descarga la hoja de vida con un enlace temporal; C (anónimo) no.
    const firmada = await A.db.storage.from("hojas-de-vida").createSignedUrl(ruta, 60);
    expect(firmada.error).toBeNull();
    expect((await fetch(firmada.data!.signedUrl)).status).toBe(200);
    expect((await cliente().storage.from("hojas-de-vida").createSignedUrl(ruta, 60)).error).not.toBeNull();
    expect((await A.db.from("solicitud").select("telefono").eq("id", solicitudId).single()).data?.telefono).toBe("300 123 4567");

    const aNombreDeA = await B.db.from("solicitud").insert({ ...postulacion, solicitante: A.id });
    expect(aNombreDeA.error).not.toBeNull();

    expect((await A.db.from("solicitud").select("id").eq("id", solicitudId)).data).toHaveLength(1);
    expect((await B.db.from("contacto").select("correo").eq("perfil_id", A.id)).data).toEqual([]);
    expect((await B.db.from("perfil").update({ nombre: "Hackeado" }).eq("id", A.id).select()).data).toEqual([]);
  });

  it("aceptar: B no puede aceptarse; A acepta y ambos ven el correo del otro", async () => {
    const propia = await B.db.from("solicitud").update({ estado: "aceptada" }).eq("id", solicitudId);
    expect(propia.error?.message).toMatch(/Solo el creador/);

    expect((await A.db.from("solicitud").update({ estado: "aceptada" }).eq("id", solicitudId)).error).toBeNull();
    expect((await A.db.from("contacto").select("correo").eq("perfil_id", B.id).single()).data?.correo).toBe(correoB);
    expect((await B.db.from("contacto").select("correo").eq("perfil_id", A.id).single()).data?.correo).toBe(correoA);
  });

  it("eliminar la cuenta: B borra solo la suya", async () => {
    expect((await B.db.from("perfil").delete().eq("id", A.id).select()).data).toEqual([]);
    // Lo que hace la acción eliminarCuenta antes de llamar a la función.
    expect((await B.db.storage.from("hojas-de-vida").remove([`${B.id}/${oportunidadId}.pdf`])).error).toBeNull();

    expect((await B.db.rpc("eliminar_mi_cuenta")).error).toBeNull();
    expect((await admin.auth.admin.getUserById(B.id)).data.user).toBeNull();
    expect((await admin.from("perfil").select("id").eq("id", B.id)).data).toEqual([]);
    expect((await admin.from("solicitud").select("id").eq("id", solicitudId)).data).toEqual([]);

    expect((await admin.auth.admin.getUserById(A.id)).data.user?.email).toBe(correoA);
    expect((await A.db.from("oportunidad").select("id").eq("id", oportunidadId)).data).toHaveLength(1);
    expect((await A.db.from("contacto").select("correo").eq("perfil_id", B.id)).data).toEqual([]);
    expect((await admin.storage.from("hojas-de-vida").list(B.id)).data).toEqual([]);
  });
});
