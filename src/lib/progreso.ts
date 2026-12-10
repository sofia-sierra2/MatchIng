/** Barra de progreso del perfil: 6 pasos (ver propuesta de rediseño). */
export interface DatosProgreso {
  presentacion: string | null;
  programa: string;
  semestre: number;
  intereses: string[];
  habilidades: string[];
  franjas: string[];
}

export function progresoPerfil(p: DatosProgreso) {
  const pasos = [
    { nombre: "Escribe una presentación breve", listo: !!p.presentacion && p.presentacion.trim().length >= 20 },
    { nombre: "Indica programa y semestre", listo: !!p.programa && p.semestre >= 1 },
    { nombre: "Elige 3 intereses o más", listo: new Set(p.intereses).size >= 3 },
    { nombre: "Elige 2 habilidades o más", listo: new Set(p.habilidades).size >= 2 },
    { nombre: "Marca tus horarios disponibles", listo: p.franjas.length > 0 },
    { nombre: "Revisa la visibilidad de tu perfil", listo: true },
  ];
  const hechos = pasos.filter((x) => x.listo).length;
  return { pasos, hechos, total: pasos.length, porcentaje: Math.round((hechos / pasos.length) * 100) };
}
