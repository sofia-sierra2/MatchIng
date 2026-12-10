/**
 * Textos de datos personales de la interfaz, como contenido versionado.
 *
 * BORRADOR, pendiente de concepto de la Dirección Jurídica (Ley 1581 de 2012).
 * Cuando llegue el texto definitivo: cambia los textos, sube la versión y marca
 * borrador = false. El aviso completo vive en la tabla aviso_privacidad.
 */
export const AVISOS = {
  version: "0.2-borrador",
  borrador: true,
  marcaBorrador: "BORRADOR, pendiente de Jurídica",

  /** Aviso corto: onboarding y Perfil. */
  comoUsamosTusDatos: {
    titulo: "Cómo usamos tus datos",
    puntos: [
      "Usamos tu nombre, programa, semestre, intereses, habilidades y horarios para mostrarte a otros estudiantes autenticados y sugerirte oportunidades.",
      "Tu correo institucional no se muestra a nadie hasta que ambas partes aceptan una conexión.",
      "Si te postulas a algo, quien lo publicó ve los datos de contacto que pongas en esa postulación y tu hoja de vida si la pide.",
      "No pedimos datos sensibles.",
      "Puedes ver, corregir y borrar tus datos, o eliminar tu cuenta, cuando quieras desde tu perfil.",
    ],
  },

  /** Casilla obligatoria del consentimiento. */
  casillaConsentimiento: (version: string) =>
    `Leí y acepto el tratamiento de mis datos personales según el aviso de privacidad, versión ${version}.`,

  /** Pie de las tarjetas y del detalle. */
  contactoMutuo: "Tu contacto solo se muestra si ambas partes aceptan",

  /** Encima del botón de enviar postulación. */
  postulacion:
    "Quien publicó esta oportunidad verá tu nombre, correo, teléfono, semestre y motivo, y tu hoja de vida si la adjuntas. Solo los usa para evaluar tu postulación y contactarte.",

  /** Formulario de propuestas a la Facultad. */
  propuesta: "Tu propuesta la leen solo los administradores de MatchIng y la Facultad, con tu nombre para poder responderte.",

  /** Canal de consultas y reclamos (pendiente de definir el responsable: ruta A o B). */
  canalReclamos: {
    titulo: "Consultas y reclamos sobre tus datos",
    valor: "[por definir]",
  },

  eliminarCuenta: {
    titulo: "Eliminar mi cuenta",
    descripcion: "Se borran tu perfil, tus publicaciones, tus postulaciones y tus hojas de vida. No se puede deshacer.",
    confirmacion: "ELIMINAR",
  },
} as const;
