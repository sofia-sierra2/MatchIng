import { describe, expect, it } from "vitest";
import {
  calcularMatch,
  cobertura,
  contexto,
  jaccard,
  sugerirOportunidades,
  sugerirPersonas,
  type OportunidadMatch,
  type PerfilMatch,
} from "./match";

const perfil = (p: Partial<PerfilMatch> = {}): PerfilMatch => ({
  id: "ana",
  programa: "Ingeniería de Sistemas",
  semestre: 6,
  intereses: ["Inteligencia artificial", "Ciencia de datos"],
  habilidades: ["Python", "SQL"],
  franjas: ["1-tarde", "3-tarde"],
  ...p,
});

const oportunidad = (o: Partial<OportunidadMatch> = {}): OportunidadMatch => ({
  id: "op1",
  creador: "beto",
  estado: "abierta",
  fechaCierre: null,
  intereses: ["Inteligencia artificial", "Ciencia de datos"],
  habilidades: ["Python", "SQL"],
  franjas: ["1-tarde", "3-tarde"],
  programaObjetivo: null,
  semestreMin: null,
  semestreMax: null,
  ...o,
});

const HOY = "2026-10-28";

describe("jaccard", () => {
  it("da 1 con conjuntos iguales y 0 sin coincidencias", () => {
    expect(jaccard(["a", "b"], ["b", "a"])).toBe(1);
    expect(jaccard(["a"], ["b"])).toBe(0);
  });
  it("calcula |A∩B| / |A∪B|", () => {
    expect(jaccard(["a", "b", "c"], ["b", "c", "d"])).toBeCloseTo(2 / 4);
  });
  it("da 0 con dos conjuntos vacíos", () => {
    expect(jaccard([], [])).toBe(0);
  });
  it("ignora mayúsculas, espacios y duplicados", () => {
    expect(jaccard(["Python ", "python"], ["PYTHON"])).toBe(1);
  });
});

describe("cobertura", () => {
  it("es la proporción de lo requerido que se tiene", () => {
    expect(cobertura(["Python", "SQL", "Java", "C++"], ["Python", "SQL"])).toBe(0.5);
  });
  it("da 1 si no se requiere nada", () => {
    expect(cobertura([], ["Python"])).toBe(1);
  });
  it("las habilidades extra del perfil no restan", () => {
    expect(cobertura(["Python"], ["Python", "SQL", "Java"])).toBe(1);
  });
});

describe("contexto", () => {
  it("da 1 si la oportunidad es abierta a todos", () => {
    expect(contexto(perfil(), oportunidad())).toBe(1);
  });
  it("da 0,5 si coincide el programa pero no el semestre", () => {
    expect(
      contexto(perfil(), oportunidad({ programaObjetivo: "Ingeniería de Sistemas", semestreMin: 8 })),
    ).toBe(0.5);
  });
  it("da 0 si no coincide nada", () => {
    expect(
      contexto(perfil(), oportunidad({ programaObjetivo: "Ingeniería Civil", semestreMax: 4 })),
    ).toBe(0);
  });
  it("incluye los extremos del rango de semestres", () => {
    expect(contexto(perfil({ semestre: 6 }), oportunidad({ semestreMin: 6, semestreMax: 6 }))).toBe(1);
  });
});

describe("calcularMatch", () => {
  it("da 100 cuando todo coincide", () => {
    expect(calcularMatch(perfil(), oportunidad()).puntaje).toBe(100);
  });

  it("aplica los pesos 40/30/20/10", () => {
    // intereses 1/3, habilidades 1/2, disponibilidad 1/2, contexto 0,5
    const r = calcularMatch(
      perfil({ intereses: ["IA", "Datos"], habilidades: ["Python"], franjas: ["1-tarde"] }),
      oportunidad({
        intereses: ["IA", "Robótica"],
        habilidades: ["Python", "Java"],
        franjas: ["1-tarde", "2-manana"],
        programaObjetivo: "Ingeniería Civil",
      }),
    );
    expect(r.desglose).toEqual({ intereses: 1 / 3, habilidades: 0.5, disponibilidad: 0.5, contexto: 0.5 });
    expect(r.puntaje).toBe(Math.round(100 * (0.4 / 3 + 0.15 + 0.1 + 0.05))); // 43
  });

  it("da solo el puntaje de contexto, habilidades y horario cuando no piden nada y no hay intereses en común", () => {
    const r = calcularMatch(
      perfil({ intereses: ["Finanzas"] }),
      oportunidad({ intereses: ["Robótica"], habilidades: [], franjas: [] }),
    );
    expect(r.puntaje).toBe(60);
  });

  it("explica las razones en español", () => {
    const r = calcularMatch(perfil(), oportunidad({ programaObjetivo: "Ingeniería de Sistemas" }));
    expect(r.razones).toContain("Coinciden en Inteligencia artificial y Ciencia de datos");
    expect(r.razones).toContain("Tiene todas las habilidades pedidas (Python y SQL)");
    expect(r.razones).toContain("Disponible en 100 % de los horarios");
    expect(r.razones).toContain("Pensada para Ingeniería de Sistemas");
  });

  it("dice cuántas habilidades tiene si no son todas", () => {
    const r = calcularMatch(perfil(), oportunidad({ habilidades: ["Python", "Java", "C++"] }));
    expect(r.razones).toContain("Tiene 1 de 3 habilidades pedidas");
  });

  it("siempre está entre 0 y 100", () => {
    const r = calcularMatch(
      perfil({ intereses: [], habilidades: [], franjas: [], semestre: 1 }),
      oportunidad({ programaObjetivo: "Otra", semestreMin: 10 }),
    );
    expect(r.puntaje).toBe(0);
    expect(r.razones).toEqual([]);
  });
});

describe("sugerirOportunidades", () => {
  const buena = oportunidad({ id: "buena" });
  const media = oportunidad({ id: "media", habilidades: ["Python", "Java"] });
  const mala = oportunidad({
    id: "mala",
    intereses: ["Construcción"],
    habilidades: ["AutoCAD"],
    franjas: ["6-manana"],
    programaObjetivo: "Ingeniería Civil",
  });

  it("ordena de mayor a menor y oculta las de menos de 40", () => {
    const ids = sugerirOportunidades(perfil(), [mala, media, buena], { hoy: HOY }).map((s) => s.item.id);
    expect(ids).toEqual(["buena", "media"]);
  });

  it("no vuelve a mostrar las descartadas", () => {
    const ids = sugerirOportunidades(perfil(), [buena, media], { hoy: HOY, descartadas: ["buena"] }).map(
      (s) => s.item.id,
    );
    expect(ids).toEqual(["media"]);
  });

  it("excluye las propias, las cerradas y las vencidas", () => {
    const r = sugerirOportunidades(
      perfil(),
      [
        oportunidad({ id: "propia", creador: "ana" }),
        oportunidad({ id: "cerrada", estado: "cerrada" }),
        oportunidad({ id: "vencida", fechaCierre: "2026-10-27" }),
        oportunidad({ id: "cierra-hoy", fechaCierre: HOY }),
      ],
      { hoy: HOY },
    );
    expect(r.map((s) => s.item.id)).toEqual(["cierra-hoy"]);
  });

  it("con respaldo, completa con las más cercanas aunque no lleguen a 40", () => {
    const r = sugerirOportunidades(perfil(), [mala, media, buena], { hoy: HOY, respaldo: 3 });
    expect(r.map((s) => [s.item.id, s.respaldo ?? false])).toEqual([
      ["buena", false],
      ["media", false],
      ["mala", true],
    ]);
    expect(r[2].resultado.razones.length).toBeGreaterThan(0);
  });

  it("el respaldo nunca trae vencidas, cerradas ni propias", () => {
    const r = sugerirOportunidades(
      perfil(),
      [
        oportunidad({ id: "propia", creador: "ana" }),
        oportunidad({ id: "cerrada", estado: "cerrada" }),
        oportunidad({ id: "vencida", fechaCierre: "2026-10-27" }),
      ],
      { hoy: HOY, respaldo: 5 },
    );
    expect(r).toEqual([]);
  });

  it("sin respaldo un perfil vacío no ve nada; con respaldo ve las vigentes", () => {
    const vacio = perfil({ intereses: [], habilidades: [], franjas: [] });
    expect(sugerirOportunidades(vacio, [mala, media], { hoy: HOY })).toEqual([]);
    expect(sugerirOportunidades(vacio, [mala, media], { hoy: HOY, respaldo: 5 })).toHaveLength(2);
  });
});

describe("sugerirPersonas", () => {
  it("devuelve personas afines a una oportunidad, sin incluir al creador", () => {
    const op = oportunidad({ creador: "beto" });
    const r = sugerirPersonas(op, [
      perfil({ id: "beto" }),
      perfil({ id: "ana" }),
      perfil({ id: "carla", intereses: ["Finanzas"], habilidades: [], franjas: [], semestre: 1, programa: "X" }),
    ]);
    expect(r.map((s) => s.item.id)).toEqual(["ana"]);
  });
});
