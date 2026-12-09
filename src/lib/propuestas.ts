export const TIPOS_PROPUESTA = {
  tema: { etiqueta: "Un tema nuevo", ayuda: "Algo que te interesa y que todavía no tiene semillero o grupo." },
  proyecto: { etiqueta: "Una idea de proyecto", ayuda: "Un proyecto que te gustaría hacer o que alguien debería liderar." },
  publicar: { etiqueta: "Quiero publicar", ayuda: "Lideras un semillero, proyecto o grupo y necesitas autorización." },
  otro: { etiqueta: "Otra cosa", ayuda: "Cualquier comentario para la Facultad." },
} as const;
export type TipoPropuesta = keyof typeof TIPOS_PROPUESTA;

export const ESTADOS_PROPUESTA = {
  nueva: "Nueva",
  en_revision: "En revisión",
  respondida: "Respondida",
  archivada: "Archivada",
} as const;
