import { describe, expect, it } from "vitest";
import { formatearBloque, franjasDeBloques, leerBloques } from "./horario";

describe("franjasDeBloques", () => {
  it("un bloque dentro de una franja da solo esa franja", () => {
    expect(franjasDeBloques([{ dia: 1, inicio: "14:00", fin: "16:00" }])).toEqual(["1-tarde"]);
  });
  it("un bloque que cruza el mediodía toca mañana y tarde", () => {
    expect(franjasDeBloques([{ dia: 3, inicio: "10:00", fin: "13:00" }])).toEqual(["3-manana", "3-tarde"]);
  });
  it("terminar justo a las 12:00 no cuenta como tarde", () => {
    expect(franjasDeBloques([{ dia: 2, inicio: "08:00", fin: "12:00" }])).toEqual(["2-manana"]);
  });
  it("no repite franjas", () => {
    expect(franjasDeBloques([{ dia: 5, inicio: "18:00", fin: "19:00" }, { dia: 5, inicio: "20:00", fin: "21:30" }])).toEqual(["5-noche"]);
  });
});

describe("leerBloques", () => {
  it("ordena por día y hora e ignora filas vacías", () => {
    expect(leerBloques(["3", "", "1"], ["09:00", "", "14:00"], ["11:00", "", "16:00"])).toEqual({
      bloques: [{ dia: 1, inicio: "14:00", fin: "16:00" }, { dia: 3, inicio: "09:00", fin: "11:00" }],
    });
  });
  it("pide al menos un horario", () => {
    expect(leerBloques([""], [""], [""])).toEqual({ error: "Agrega al menos un horario con día y horas." });
  });
  it("rechaza un bloque que termina antes de empezar", () => {
    expect(leerBloques(["2"], ["16:00"], ["14:00"])).toEqual({ error: "El horario del martes termina antes de empezar." });
  });
  it("rechaza filas incompletas", () => {
    expect("error" in leerBloques(["2"], ["16:00"], [""])).toBe(true);
  });
});

it("formatearBloque", () => {
  expect(formatearBloque({ dia: 4, inicio: "07:00:00", fin: "09:30:00" })).toBe("Jue 07:00–09:30");
});
