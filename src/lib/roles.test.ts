import { describe, expect, it } from "vitest";
import { avisoCambioRol, enlacesPara, etiquetaRol, huellaRol, type Rol } from "./roles";

const rutas = (rol: Rol) => enlacesPara(rol).map((e) => e.href);

describe("enlacesPara", () => {
  it("el estudiante propone pero no crea ni administra", () => {
    expect(rutas("estudiante")).toContain("/proponer");
    expect(rutas("estudiante")).not.toContain("/oportunidades/nueva");
    expect(rutas("estudiante").some((r) => r.startsWith("/admin"))).toBe(false);
  });

  it("el estudiante con permiso crea en lugar de proponer", () => {
    expect(rutas("publicador")).toContain("/oportunidades/nueva");
    expect(rutas("publicador")).not.toContain("/proponer");
    expect(rutas("publicador").some((r) => r.startsWith("/admin"))).toBe(false);
  });

  it("la administración ve su panel y no las pantallas de estudiante", () => {
    expect(rutas("admin")).toEqual(expect.arrayContaining(["/admin", "/admin/permisos", "/admin/propuestas", "/oportunidades/nueva"]));
    expect(rutas("admin")).not.toContain("/");
    expect(rutas("admin")).not.toContain("/proponer");
  });

  it("cada rol tiene exactamente 5 enlaces en la barra del celular y uno destacado", () => {
    for (const rol of ["estudiante", "publicador", "admin"] as Rol[]) {
      const movil = enlacesPara(rol).filter((e) => e.movil);
      expect(movil).toHaveLength(5);
      expect(movil.filter((e) => e.destacado)).toHaveLength(1);
    }
  });
});

describe("huellaRol", () => {
  it("cambia al dar o quitar el permiso, o al cambiar los tipos, pero no por el orden", () => {
    const est = huellaRol({ rol: "estudiante", tipos: [], organizacion: null });
    const pub = huellaRol({ rol: "publicador", tipos: ["equipo", "semillero"], organizacion: "X" });
    expect(est).not.toBe(pub);
    expect(huellaRol({ rol: "publicador", tipos: ["semillero", "equipo"], organizacion: "X" })).toBe(pub);
    expect(huellaRol({ rol: "publicador", tipos: ["equipo"], organizacion: "X" })).not.toBe(pub);
  });
});

describe("avisoCambioRol", () => {
  it("avisa cuando dan o quitan el permiso", () => {
    expect(avisoCambioRol("estudiante", "publicador")).toMatch(/permiso para publicar/);
    expect(avisoCambioRol("publicador", "estudiante")).toMatch(/Ya no tienes permiso/);
  });
});

describe("etiquetaRol", () => {
  it("muestra el cargo, la organización o «Estudiante»", () => {
    expect(etiquetaRol({ rol: "admin", organizacion: null, cargo: "Decanatura" })).toBe("Decanatura");
    expect(etiquetaRol({ rol: "publicador", organizacion: "Semillero X", cargo: null })).toBe("Semillero X");
    expect(etiquetaRol({ rol: "estudiante", organizacion: null, cargo: null })).toBe("Estudiante");
  });
});
