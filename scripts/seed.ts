/**
 * Datos FALSOS para desarrollo y demo: 50 perfiles y 30 oportunidades.
 * Ningún dato corresponde a una persona real. Los correos usan el dominio
 * reservado .test para que nunca lleguen a nadie.
 *
 * Uso local:  npx supabase db reset && npm run seed
 * Uso en el sitio de demostración (Supabase en la nube):  npm run seed:nube
 *   Lee .env.nube en vez de .env.local. En la nube no se envían correos, así que
 *   prueba1 a prueba5 se crean con clave en demo.matching.test (no en javeriana.edu.co)
 *   y se apaga el dominio javeriana.edu.co para que ningún estudiante real cree cuenta.
 */
import { createClient } from "@supabase/supabase-js";
import { fakerES as faker } from "@faker-js/faker";
import { readFileSync } from "node:fs";
import { franjasDeBloques, type Bloque } from "../src/lib/horario";

const NUBE = process.argv.includes("--nube");

// Lee .env.local (o .env.nube) sin depender de dotenv.
for (const linea of readFileSync(NUBE ? ".env.nube" : ".env.local", "utf8").split("\n")) {
  const m = linea.match(/^\s*([A-Z_]+)\s*=\s*"?([^"]*)"?\s*$/);
  if (m && !process.env[m[1]]) process.env[m[1]] = m[2];
}

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
const esLocal = url?.includes("127.0.0.1") || url?.includes("localhost");
if (NUBE ? !/^https:\/\/[a-z0-9]+\.supabase\.co\/?$/.test(url ?? "") : !esLocal) {
  throw new Error(
    NUBE
      ? "seed:nube espera la URL del proyecto de Supabase en .env.nube (https://xxxx.supabase.co). URL actual: " + url
      : "El seed solo corre contra Supabase local. Para el sitio de demostración usa npm run seed:nube. URL actual: " + url,
  );
}
const db = createClient(url, serviceKey, { auth: { persistSession: false } });

faker.seed(2026);

// Las fechas se calculan desde HOY para que el demo funcione cualquier día:
// cada oportunidad empezó hace 0 a 21 días y cierra dentro de 3 a 13 semanas.
const HOY = new Date();
const diasDesdeHoy = (dias: number) => {
  const d = new Date(HOY);
  d.setDate(d.getDate() + dias);
  return d.toISOString().slice(0, 10);
};

export const DOMINIO = "demo.matching.test";
export const CLAVE_DEMO = "demo-matching-2026";
const AVISO = "0.2-borrador";

const PROGRAMAS: Record<string, { intereses: string[]; habilidades: string[] }> = {
  "Ingeniería de Sistemas": {
    intereses: ["Inteligencia artificial", "Ciencia de datos", "Desarrollo web", "Desarrollo móvil", "Ciberseguridad", "Videojuegos"],
    habilidades: ["Python", "JavaScript", "SQL", "Java", "Machine learning", "Figma"],
  },
  "Ingeniería Industrial": {
    intereses: ["Logística", "Finanzas", "Emprendimiento", "Sostenibilidad", "Ciencia de datos"],
    habilidades: ["Excel avanzado", "Estadística", "Gestión de proyectos", "SQL", "Python"],
  },
  "Ingeniería Civil": {
    intereses: ["Construcción", "Sostenibilidad", "Energías renovables", "Logística"],
    habilidades: ["AutoCAD", "MATLAB", "Excel avanzado", "Gestión de proyectos"],
  },
  "Ingeniería Electrónica": {
    intereses: ["Internet de las cosas", "Robótica", "Energías renovables", "Inteligencia artificial"],
    habilidades: ["C++", "Arduino", "MATLAB", "Python"],
  },
  "Ingeniería Mecánica": {
    intereses: ["Robótica", "Energías renovables", "Sostenibilidad", "Construcción"],
    habilidades: ["MATLAB", "AutoCAD", "C++", "Arduino"],
  },
  Bioingeniería: {
    intereses: ["Bioingeniería", "Inteligencia artificial", "Ciencia de datos", "Investigación"],
    habilidades: ["Python", "MATLAB", "Estadística", "Investigación"],
  },
};
const TRANSVERSALES = ["Inglés", "Comunicación", "Gestión de proyectos", "Investigación", "Emprendimiento", "Diseño UX"];
const FRANJAS = ["manana", "tarde", "noche"] as const;

type Tipo = "equipo" | "proyecto" | "semillero" | "egresado" | "empresa" | "intercambio";
const PLANTILLAS: { tipo: Tipo; titulo: string; programa?: string; intereses: string[]; habilidades: string[] }[] = [
  { tipo: "equipo", titulo: "Equipo para hackatón de IA aplicada a salud", intereses: ["Inteligencia artificial", "Bioingeniería"], habilidades: ["Python", "Machine learning"] },
  { tipo: "equipo", titulo: "Buscamos frontend para app de movilidad universitaria", intereses: ["Desarrollo web", "Desarrollo móvil"], habilidades: ["JavaScript", "Figma"] },
  { tipo: "equipo", titulo: "Equipo para concurso de robots seguidores de línea", programa: "Ingeniería Electrónica", intereses: ["Robótica"], habilidades: ["Arduino", "C++"] },
  { tipo: "equipo", titulo: "Compañeros para reto de emprendimiento sostenible", intereses: ["Emprendimiento", "Sostenibilidad"], habilidades: ["Gestión de proyectos", "Comunicación"] },
  { tipo: "equipo", titulo: "Equipo para CTF de ciberseguridad", intereses: ["Ciberseguridad"], habilidades: ["Python", "SQL"] },
  { tipo: "equipo", titulo: "Equipo de videojuego para Global Game Jam", intereses: ["Videojuegos", "Diseño UX"], habilidades: ["C++", "Figma"] },
  { tipo: "equipo", titulo: "Grupo de estudio para la Olimpiada de Optimización", programa: "Ingeniería Industrial", intereses: ["Logística"], habilidades: ["Excel avanzado", "Estadística"] },
  { tipo: "equipo", titulo: "Equipo para concurso de puentes de madera", programa: "Ingeniería Civil", intereses: ["Construcción"], habilidades: ["AutoCAD", "MATLAB"] },
  { tipo: "proyecto", titulo: "Dashboard de calidad del aire con sensores IoT", intereses: ["Internet de las cosas", "Ciencia de datos"], habilidades: ["Arduino", "Python"] },
  { tipo: "proyecto", titulo: "Prototipo de prótesis de mano impresa en 3D", intereses: ["Bioingeniería", "Robótica"], habilidades: ["MATLAB", "Arduino"] },
  { tipo: "proyecto", titulo: "App para compartir apuntes entre estudiantes", intereses: ["Desarrollo móvil", "Desarrollo web"], habilidades: ["JavaScript", "SQL"] },
  { tipo: "proyecto", titulo: "Modelo de rutas para recolección de reciclaje en el campus", intereses: ["Logística", "Sostenibilidad"], habilidades: ["Python", "Estadística"] },
  { tipo: "proyecto", titulo: "Panel solar con seguimiento del sol para la cafetería", intereses: ["Energías renovables"], habilidades: ["Arduino", "C++"] },
  { tipo: "proyecto", titulo: "Chatbot de preguntas frecuentes de la Facultad", intereses: ["Inteligencia artificial", "Desarrollo web"], habilidades: ["Python", "JavaScript"] },
  { tipo: "proyecto", titulo: "Análisis de deserción estudiantil con datos abiertos", intereses: ["Ciencia de datos"], habilidades: ["Python", "Estadística", "SQL"] },
  { tipo: "semillero", titulo: "Semillero de visión por computador busca nuevos integrantes", intereses: ["Inteligencia artificial", "Investigación"], habilidades: ["Python", "Machine learning"] },
  { tipo: "semillero", titulo: "Semillero de materiales sostenibles para construcción", programa: "Ingeniería Civil", intereses: ["Construcción", "Sostenibilidad", "Investigación"], habilidades: ["Investigación"] },
  { tipo: "semillero", titulo: "Semillero de robótica móvil", intereses: ["Robótica", "Investigación"], habilidades: ["C++", "MATLAB"] },
  { tipo: "semillero", titulo: "Semillero de analítica para cadenas de suministro", intereses: ["Logística", "Ciencia de datos"], habilidades: ["Python", "Excel avanzado"] },
  { tipo: "semillero", titulo: "Semillero de señales biomédicas", programa: "Bioingeniería", intereses: ["Bioingeniería", "Investigación"], habilidades: ["MATLAB", "Estadística"] },
  { tipo: "semillero", titulo: "Semillero de ciberseguridad ofensiva y defensiva", intereses: ["Ciberseguridad", "Investigación"], habilidades: ["Python"] },
  { tipo: "egresado", titulo: "Egresada busca practicante de datos en startup de agrotech", intereses: ["Ciencia de datos", "Emprendimiento"], habilidades: ["Python", "SQL"] },
  { tipo: "egresado", titulo: "Mentoría de egresados para emprendimientos de ingeniería", intereses: ["Emprendimiento"], habilidades: ["Comunicación"] },
  { tipo: "egresado", titulo: "Egresado ofrece proyecto de automatización industrial", programa: "Ingeniería Mecánica", intereses: ["Robótica"], habilidades: ["C++", "MATLAB"] },
  { tipo: "empresa", titulo: "Empresa aliada: práctica en desarrollo web", intereses: ["Desarrollo web"], habilidades: ["JavaScript", "SQL", "Inglés"] },
  { tipo: "empresa", titulo: "Empresa aliada: práctica en planeación de la demanda", programa: "Ingeniería Industrial", intereses: ["Logística", "Finanzas"], habilidades: ["Excel avanzado", "Estadística"] },
  { tipo: "empresa", titulo: "Empresa aliada: reto de eficiencia energética", intereses: ["Energías renovables", "Sostenibilidad"], habilidades: ["MATLAB", "Gestión de proyectos"] },
  { tipo: "intercambio", titulo: "Intercambio de un semestre en ingeniería en Alemania", intereses: ["Investigación"], habilidades: ["Inglés"] },
  { tipo: "intercambio", titulo: "Pasantía de investigación de verano en México", intereses: ["Investigación", "Inteligencia artificial"], habilidades: ["Inglés", "Python"] },
  { tipo: "intercambio", titulo: "Doble titulación en ingeniería industrial en Francia", programa: "Ingeniería Industrial", intereses: ["Logística"], habilidades: ["Inglés"] },
];

/** 1 a 3 bloques de 2 horas en días distintos, entre 7:00 y 20:00. */
function bloquesAleatorios(): Bloque[] {
  const dias = faker.helpers.arrayElements([1, 2, 3, 4, 5, 6], { min: 1, max: 3 });
  return dias.map((dia) => {
    const h = faker.helpers.arrayElement([7, 9, 11, 14, 16, 18]);
    return { dia, inicio: `${String(h).padStart(2, "0")}:00`, fin: `${String(h + 2).padStart(2, "0")}:00` };
  });
}

function franjasAleatorias(min: number, max: number) {
  const todas = [1, 2, 3, 4, 5, 6].flatMap((dia) => FRANJAS.map((franja) => ({ dia, franja })));
  return faker.helpers.arrayElements(todas, { min, max });
}

// Cuentas para probar el ingreso real con enlace al correo. En local los correos llegan al
// buzón local (http://127.0.0.1:54324) y no salen a internet. En la nube (--nube) se crean
// en demo.matching.test con clave, porque un correo @javeriana.edu.co real podría ser de alguien.
const correoPrueba = (n: number) => `prueba${n}@${NUBE ? DOMINIO : "javeriana.edu.co"}`;
const CUENTAS_PRUEBA: {
  correo: string; nombre: string; programa: string; semestre: number; presentacion: string;
  intereses: string[]; habilidades: string[]; franjas: [number, (typeof FRANJAS)[number]][]; admin?: boolean; organizacion?: string;
}[] = [
  { correo: correoPrueba(1), nombre: "Prueba Uno", programa: "Ingeniería de Sistemas", semestre: 7,
    presentacion: "Cuenta de prueba 1. Me interesa la IA y armar equipo para hackatones.",
    intereses: ["Inteligencia artificial", "Ciencia de datos"], habilidades: ["Python", "Machine learning", "SQL"],
    franjas: [[1, "tarde"], [3, "tarde"], [5, "manana"]] },
  { correo: correoPrueba(2), nombre: "Prueba Dos", programa: "Ingeniería Industrial", semestre: 5,
    presentacion: "Cuenta de prueba 2. Logística, finanzas y optimización.",
    intereses: ["Logística", "Finanzas", "Emprendimiento"], habilidades: ["Excel avanzado", "Estadística"],
    franjas: [[2, "manana"], [4, "manana"], [4, "tarde"]] },
  { correo: correoPrueba(3), nombre: "Prueba Tres", programa: "Ingeniería Electrónica", semestre: 8,
    presentacion: "Cuenta de prueba 3. Robótica e internet de las cosas.",
    intereses: ["Robótica", "Internet de las cosas"], habilidades: ["Arduino", "C++", "MATLAB"],
    franjas: [[1, "noche"], [2, "noche"], [6, "manana"]], organizacion: "Semillero de robótica móvil" },
  { correo: correoPrueba(4), nombre: "Prueba Cuatro", programa: "Ingeniería Civil", semestre: 3,
    presentacion: "Cuenta de prueba 4. Primeros semestres, con ganas de entrar a un semillero.",
    intereses: ["Construcción", "Sostenibilidad"], habilidades: ["AutoCAD"],
    franjas: [[3, "manana"], [5, "tarde"]] },
  { correo: correoPrueba(5), nombre: "Prueba Cinco (admin)", programa: "Bioingeniería", semestre: 9,
    presentacion: "Cuenta de prueba 5, con rol de administrador para publicar oportunidades curadas.",
    intereses: ["Bioingeniería", "Investigación"], habilidades: ["MATLAB", "Estadística", "Python"],
    franjas: [[1, "manana"], [2, "tarde"], [3, "manana"]], admin: true },
];

async function borrarUsuariosDemo() {
  const { data, error } = await db.auth.admin.listUsers({ perPage: 1000 });
  if (error) throw error;
  const prueba = new Set(CUENTAS_PRUEBA.map((c) => c.correo));
  for (const u of data.users.filter((u) => u.email?.endsWith("@" + DOMINIO) || prueba.has(u.email ?? ""))) {
    await db.auth.admin.deleteUser(u.id);
  }
}

async function ok<T>(p: PromiseLike<{ data: T; error: unknown }>): Promise<NonNullable<T>> {
  const { data, error } = await p;
  if (error) throw error;
  return data as NonNullable<T>;
}

/** Sitio de demostración: solo se aceptan cuentas demo.matching.test (ver migración 2). */
async function soloDominioDemo() {
  await ok(db.from("dominio_permitido").upsert({ dominio: DOMINIO, nota: "Usuarios falsos del sitio de demostración" }));
  await ok(db.from("dominio_permitido").delete().eq("dominio", "javeriana.edu.co"));
}

async function main() {
  if (NUBE) await soloDominioDemo();
  await borrarUsuariosDemo();
  await ok(db.from("consentimiento").delete().gte("id", 0));

  const etiquetas = await ok(db.from("etiqueta").select("id, nombre"));
  const idEtiqueta = new Map(etiquetas.map((e) => [e.nombre, e.id]));
  const etq = (nombre: string) => {
    const id = idEtiqueta.get(nombre);
    if (!id) throw new Error("Etiqueta desconocida: " + nombre);
    return id;
  };

  // --- 50 perfiles -------------------------------------------------------
  const programas = Object.keys(PROGRAMAS);
  const perfiles: { id: string; programa: string; nombre: string; correo: string; semestre: number }[] = [];

  for (let i = 0; i < 50; i++) {
    const correo =
      i === 0 ? `demo@${DOMINIO}` : i === 1 ? `admin@${DOMINIO}` : `estudiante${String(i).padStart(2, "0")}@${DOMINIO}`;
    const nombre =
      i === 0 ? "Valentina Prueba" : i === 1 ? "Admin MatchIng" : `${faker.person.firstName()} ${faker.person.lastName()}`;
    const programa = i === 0 ? "Ingeniería de Sistemas" : faker.helpers.arrayElement(programas);

    const { data, error } = await db.auth.admin.createUser({
      email: correo,
      password: CLAVE_DEMO,
      email_confirm: true,
    });
    if (error) throw error;
    const id = data.user.id;
    const semestre = i === 0 ? 6 : faker.number.int({ min: 1, max: 10 });
    perfiles.push({ id, programa, nombre, correo, semestre });

    await ok(
      db.from("perfil").insert({
        id,
        nombre,
        programa,
        semestre,
        presentacion: faker.helpers.arrayElement([
          `Estudiante de ${programa}. Me interesa aprender haciendo y armar equipo para proyectos reales.`,
          "Busco proyectos donde pueda aplicar lo que veo en clase.",
          "Me gustan los retos y las hackatones. Siempre dispuesto/a a aprender.",
          null,
        ]),
        visibilidad: faker.helpers.weightedArrayElement([
          { weight: 9, value: "visible" },
          { weight: 1, value: "oculto" },
        ]),
      }),
    );
    await ok(db.from("contacto").insert({ perfil_id: id, correo }));
    await ok(db.from("consentimiento").insert({ usuario_id: id, aviso_version: AVISO }));

    const base = PROGRAMAS[programa];
    // Valentina (usuario de prueba) tiene un perfil fijo para que el demo muestre buenas sugerencias.
    const intereses = i === 0 ? ["Inteligencia artificial", "Ciencia de datos", "Desarrollo web"] : faker.helpers.arrayElements([...new Set([...base.intereses, ...TRANSVERSALES.slice(4)])], { min: 2, max: 4 });
    const habilidades = i === 0 ? ["Python", "SQL", "JavaScript", "Machine learning"] : faker.helpers.arrayElements([...new Set([...base.habilidades, ...TRANSVERSALES.slice(0, 4)])], { min: 2, max: 4 });
    await ok(
      db.from("perfil_etiqueta").insert([
        ...intereses.map((n) => ({ perfil_id: id, etiqueta_id: etq(n), clase: "interes" })),
        ...habilidades.map((n) => ({ perfil_id: id, etiqueta_id: etq(n), clase: "habilidad" })),
      ]),
    );
    await ok(db.from("disponibilidad").insert((i === 0
      ? [1, 2, 3, 4, 5].flatMap((dia) => (["manana", "tarde"] as const).map((franja) => ({ dia, franja })))
      : franjasAleatorias(3, 8)
    ).map((f) => ({ perfil_id: id, ...f }))));
  }

  const [demo, admin] = perfiles;
  await ok(db.from("administrador").insert({ perfil_id: admin.id }));

  // --- 5 cuentas para entrar con enlace (sin contraseña) ------------------
  for (const c of CUENTAS_PRUEBA) {
    const { data, error } = await db.auth.admin.createUser({
      email: c.correo,
      email_confirm: true,
      ...(NUBE ? { password: CLAVE_DEMO } : {}),
    });
    if (error) throw error;
    const id = data.user.id;
    await ok(db.from("perfil").insert({ id, nombre: c.nombre, programa: c.programa, semestre: c.semestre, presentacion: c.presentacion }));
    await ok(db.from("contacto").insert({ perfil_id: id, correo: c.correo }));
    await ok(db.from("consentimiento").insert({ usuario_id: id, aviso_version: AVISO }));
    await ok(db.from("perfil_etiqueta").insert([
      ...c.intereses.map((n) => ({ perfil_id: id, etiqueta_id: etq(n), clase: "interes" })),
      ...c.habilidades.map((n) => ({ perfil_id: id, etiqueta_id: etq(n), clase: "habilidad" })),
    ]));
    await ok(db.from("disponibilidad").insert(c.franjas.map(([dia, franja]) => ({ perfil_id: id, dia, franja }))));
    if (c.admin) await ok(db.from("administrador").insert({ perfil_id: id }));
    if (c.organizacion) await ok(db.from("publicador").insert({ perfil_id: id, organizacion: c.organizacion, autorizado_por: admin.id }));
  }

  // --- 30 oportunidades --------------------------------------------------
  // Publicar requiere autorización: los creadores de semilleros, proyectos y equipos quedan como publicadores.
  const autorizados = new Set<string>();
  const oportunidades: { id: string; creador: string; pideHojaVida: boolean }[] = [];
  for (const [i, p] of PLANTILLAS.entries()) {
    const curada = ["egresado", "empresa", "intercambio"].includes(p.tipo);
    const creador = curada ? admin : i === 1 ? demo : faker.helpers.arrayElement(perfiles.slice(2));
    if (!curada && !autorizados.has(creador.id)) {
      autorizados.add(creador.id);
      await ok(db.from("publicador").insert({
        perfil_id: creador.id,
        organizacion: p.tipo === "semillero" ? p.titulo.split(" busca")[0] : `Grupo de ${creador.programa}`,
        autorizado_por: admin.id,
      }));
    }
    const semMin = faker.helpers.maybe(() => faker.number.int({ min: 2, max: 6 }), { probability: 0.4 }) ?? null;
    const modalidad = faker.helpers.arrayElement(["presencial", "virtual", "hibrida"] as const);
    const inicio = diasDesdeHoy(-faker.number.int({ min: 0, max: 21 }));
    const horario = bloquesAleatorios();
    const pideHojaVida = curada;
    const op = await ok(
      db
        .from("oportunidad")
        .insert({
          creador: creador.id,
          tipo: p.tipo,
          titulo: p.titulo,
          descripcion: `${p.titulo}. ${faker.helpers.arrayElement([
            "Nos reunimos una vez por semana y trabajamos el resto del tiempo de forma remota.",
            "El objetivo es presentar un prototipo funcional al final del semestre.",
            "No necesitas experiencia previa, solo ganas de aprender y compromiso.",
            "Buscamos personas comprometidas que puedan dedicar unas 4 horas semanales.",
          ])} Quien entre trabaja con un equipo de ${faker.number.int({ min: 3, max: 8 })} personas y recibe acompañamiento de un profesor de la Facultad.`,
          requisitos: [
            `Conocimientos básicos de ${p.habilidades.join(" y ")}`,
            semMin ? `Estar cursando ${semMin}.º semestre o más` : "Estar matriculado en Ingeniería",
            "Disponibilidad en el horario indicado",
          ],
          modalidad,
          lugar: modalidad === "virtual" ? null : faker.helpers.arrayElement(["Edificio José Gabriel Maldonado, lab. 302", "Edificio Ático, sala 4", "Biblioteca General, sala de grupos 2"]),
          cupos: faker.number.int({ min: 1, max: 5 }),
          fecha_inicio: inicio,
          fecha_cierre: diasDesdeHoy(faker.number.int({ min: 21, max: 90 })),
          estado: i === 29 ? "cerrada" : "abierta",
          enlace_externo: curada ? "https://example.org/oportunidad-demo" : null,
          programa_objetivo: p.programa ?? null,
          dirigida_a: `${p.programa ? `Estudiantes de ${p.programa}` : "Estudiantes de cualquier programa de Ingeniería"}${semMin ? ` desde ${semMin}.º semestre` : ""} con interés en ${p.intereses.join(" o ").toLowerCase()}.`,
          pide_hoja_vida: pideHojaVida,
          semestre_min: semMin,
          semestre_max: null,
        })
        .select("id")
        .single(),
    );
    oportunidades.push({ id: op.id, creador: creador.id, pideHojaVida });
    await ok(
      db.from("oportunidad_etiqueta").insert([
        ...p.intereses.map((n) => ({ oportunidad_id: op.id, etiqueta_id: etq(n), clase: "interes" })),
        ...p.habilidades.map((n) => ({ oportunidad_id: op.id, etiqueta_id: etq(n), clase: "habilidad" })),
      ]),
    );
    await ok(db.from("oportunidad_horario").insert(horario.map((b) => ({ oportunidad_id: op.id, dia: b.dia, hora_inicio: b.inicio, hora_fin: b.fin }))));
    await ok(db.from("oportunidad_franja").insert(franjasDeBloques(horario).map((f) => {
      const [dia, franja] = f.split("-");
      return { oportunidad_id: op.id, dia: Number(dia), franja };
    })));
  }

  // --- Solicitudes -------------------------------------------------------
  const solicitudes = new Set<string>();
  const filas: Record<string, unknown>[] = [];
  const porId = new Map(perfiles.map((p) => [p.id, p]));
  const agregar = (solicitante: string, op: (typeof oportunidades)[number], estado: string) => {
    const clave = solicitante + op.id;
    // Las que piden hoja de vida necesitan un PDF real en Storage; el seed no los crea.
    if (solicitante === op.creador || solicitudes.has(clave) || op.pideHojaVida) return;
    solicitudes.add(clave);
    const p = porId.get(solicitante)!;
    filas.push({
      solicitante,
      oportunidad_id: op.id,
      nombre_completo: p.nombre,
      correo_contacto: p.correo,
      telefono: `300 ${faker.string.numeric(3)} ${faker.string.numeric(4)}`,
      semestre: p.semestre,
      mensaje: faker.helpers.arrayElement([
        "¡Hola! Me interesa mucho porque quiero aplicar lo que vi en clase en un proyecto real.",
        "Tengo experiencia en algo parecido y me gustaría unirme para aprender más del tema.",
        "Me encantaría participar, tengo disponibilidad en las tardes y muchas ganas de aportar.",
      ]),
      estado,
    });
  };
  // Para el demo: la oportunidad de Valentina recibe solicitudes pendientes y una aceptada,
  // y ella tiene una solicitud aceptada en otra oportunidad (así se ve el contacto revelado).
  const deDemo = oportunidades[1];
  agregar(perfiles[5].id, deDemo, "aceptada");
  agregar(perfiles[6].id, deDemo, "pendiente");
  agregar(perfiles[7].id, deDemo, "pendiente");
  agregar(demo.id, oportunidades[0], "aceptada");
  while (filas.length < 45) {
    agregar(
      faker.helpers.arrayElement(perfiles.slice(2)).id,
      faker.helpers.arrayElement(oportunidades.slice(0, 29)),
      faker.helpers.weightedArrayElement([
        { weight: 5, value: "pendiente" },
        { weight: 3, value: "aceptada" },
        { weight: 1, value: "rechazada" },
      ]),
    );
  }
  await ok(db.from("solicitud").insert(filas));

  console.log(`Listo: ${perfiles.length} perfiles, ${oportunidades.length} oportunidades, ${filas.length} solicitudes.`);
  if (NUBE) {
    console.log(`Sitio de demostración: cuentas demo, admin y prueba1 a prueba5 @${DOMINIO}, clave ${CLAVE_DEMO}.`);
    console.log("El dominio javeriana.edu.co quedó apagado en este proyecto: nadie real puede crear cuenta.");
  } else {
    console.log(`Cuentas con enlace al correo: ${CUENTAS_PRUEBA.map((c) => c.correo).join(", ")} (buzón local: http://127.0.0.1:54324)`);
    console.log(`DEMO_MODE=true: usuario de prueba demo@${DOMINIO} · Admin: admin@${DOMINIO} · Clave: ${CLAVE_DEMO}`);
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
