import { describe, expect, it } from "vitest";
import { esCorreoInstitucional, modoDemo, normalizarCorreo, sitioDemo } from "./acceso";

describe("esCorreoInstitucional", () => {
  it("acepta el correo institucional sin importar mayúsculas ni espacios", () => {
    expect(esCorreoInstitucional("prueba1@javeriana.edu.co")).toBe(true);
    expect(esCorreoInstitucional("  Ana.Perez@JAVERIANA.EDU.CO ")).toBe(true);
  });

  it("rechaza otros dominios, subdominios y sufijos", () => {
    for (const correo of [
      "alguien@gmail.com",
      "x@javeriana.edu.co.otro.com",
      "x@estudiantes.javeriana.edu.co",
      "x@notjaveriana.edu.co",
      "javeriana.edu.co",
      "a@b@javeriana.edu.co",
      "@javeriana.edu.co",
      "con espacio@javeriana.edu.co",
      ".ana@javeriana.edu.co",
      "ana.@javeriana.edu.co",
      "ana..perez@javeriana.edu.co",
      "ana'--@javeriana.edu.co",
      'ana"<script>@javeriana.edu.co',
      "a".repeat(65) + "@javeriana.edu.co",
    ]) {
      expect(esCorreoInstitucional(correo), correo).toBe(false);
    }
  });

  it("limpia espacios invisibles y caracteres de ancho completo al copiar y pegar", () => {
    expect(esCorreoInstitucional("\u200Bana.perez@javeriana.edu.co\u00A0")).toBe(true);
    expect(normalizarCorreo("  ＡＮＡ@javeriana.edu.co ")).toBe("ana@javeriana.edu.co");
    expect(esCorreoInstitucional("ana_perez-2+x@javeriana.edu.co")).toBe(true);
  });
});

describe("modoDemo", () => {
  const local = "http://127.0.0.1:54321";

  it("solo se activa con DEMO_MODE=true y Supabase local", () => {
    expect(modoDemo({ DEMO_MODE: "true", NEXT_PUBLIC_SUPABASE_URL: local })).toBe(true);
    expect(modoDemo({ DEMO_MODE: "true", NEXT_PUBLIC_SUPABASE_URL: "http://localhost:54321" })).toBe(true);
  });

  it("está apagado por defecto y con cualquier otro valor", () => {
    expect(modoDemo({ NEXT_PUBLIC_SUPABASE_URL: local })).toBe(false);
    expect(modoDemo({ DEMO_MODE: "false", NEXT_PUBLIC_SUPABASE_URL: local })).toBe(false);
    expect(modoDemo({ DEMO_MODE: "1", NEXT_PUBLIC_SUPABASE_URL: local })).toBe(false);
  });

  it("no se activa contra un Supabase en la nube solo con DEMO_MODE=true", () => {
    expect(modoDemo({ DEMO_MODE: "true", NEXT_PUBLIC_SUPABASE_URL: "https://abcd.supabase.co" })).toBe(false);
    expect(modoDemo({ DEMO_MODE: "true", NEXT_PUBLIC_SUPABASE_URL: "https://127.0.0.1.evil.com" })).toBe(false);
    expect(modoDemo({ DEMO_MODE: "true" })).toBe(false);
  });
});

describe("sitio de demostración en la nube", () => {
  const nube = "https://abcd.supabase.co";

  it("necesita DEMO_MODE=true y DEMO_EN_NUBE=true", () => {
    expect(modoDemo({ DEMO_MODE: "true", DEMO_EN_NUBE: "true", NEXT_PUBLIC_SUPABASE_URL: nube })).toBe(true);
    expect(sitioDemo({ DEMO_MODE: "true", DEMO_EN_NUBE: "true", NEXT_PUBLIC_SUPABASE_URL: nube })).toBe(true);
    expect(modoDemo({ DEMO_MODE: "false", DEMO_EN_NUBE: "true", NEXT_PUBLIC_SUPABASE_URL: nube })).toBe(false);
    expect(modoDemo({ DEMO_EN_NUBE: "true", NEXT_PUBLIC_SUPABASE_URL: nube })).toBe(false);
  });

  it("exige una URL https válida", () => {
    expect(modoDemo({ DEMO_MODE: "true", DEMO_EN_NUBE: "true", NEXT_PUBLIC_SUPABASE_URL: "http://abcd.supabase.co" })).toBe(false);
    expect(modoDemo({ DEMO_MODE: "true", DEMO_EN_NUBE: "true" })).toBe(false);
  });

  it("en local no cuenta como sitio de demostración (se sigue pudiendo entrar con correo)", () => {
    expect(sitioDemo({ DEMO_MODE: "true", DEMO_EN_NUBE: "true", NEXT_PUBLIC_SUPABASE_URL: "http://127.0.0.1:54321" })).toBe(false);
    expect(sitioDemo({ DEMO_MODE: "true", NEXT_PUBLIC_SUPABASE_URL: "http://127.0.0.1:54321" })).toBe(false);
  });
});
