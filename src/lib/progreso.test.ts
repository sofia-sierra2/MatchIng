import { describe, expect, it } from "vitest";
import { progresoPerfil } from "./progreso";

const completo = {
  presentacion: "Estudiante de sistemas que quiere armar equipo.",
  programa: "Ingeniería de Sistemas",
  semestre: 6,
  intereses: ["IA", "Datos", "Web"],
  habilidades: ["Python", "SQL"],
  franjas: ["1-tarde"],
};

describe("progresoPerfil", () => {
  it("da 100 % con el perfil completo", () => {
    expect(progresoPerfil(completo).porcentaje).toBe(100);
  });
  it("cuenta los pasos que faltan", () => {
    const r = progresoPerfil({ ...completo, presentacion: null, intereses: ["IA"], franjas: [] });
    expect(r.hechos).toBe(3);
    expect(r.pasos.filter((p) => !p.listo).map((p) => p.nombre)).toEqual([
      "Escribe una presentación breve",
      "Elige 3 intereses o más",
      "Marca tus horarios disponibles",
    ]);
  });
});
