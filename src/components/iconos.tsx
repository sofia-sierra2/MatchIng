/** Iconos propios de MatchIng (engranajes, circuitos, nodos). Trazo de 1,8 px en una caja de 24. */
import type { SVGProps } from "react";

type P = SVGProps<SVGSVGElement> & { tam?: number };

function Base({ tam = 20, children, strokeWidth = 1.8, ...props }: P) {
  return (
    <svg
      width={tam}
      height={tam}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      {...props}
    >
      {children}
    </svg>
  );
}

export const IconoNodos = (p: P) => (
  <Base {...p}>
    <circle cx="5" cy="6" r="2.2" /><circle cx="19" cy="6" r="2.2" /><circle cx="12" cy="18" r="2.2" />
    <path d="M7 7l3.5 9M17 7l-3.5 9M7.2 6h9.6" />
  </Base>
);

export const IconoEngranaje = (p: P) => (
  <Base {...p}>
    <path d="M12 2.8l1.6 2.3 2.7-.7.6 2.7 2.7.7-.7 2.7 2.3 1.5-2.3 1.6.7 2.7-2.7.6-.6 2.7-2.7-.7L12 21.2l-1.6-2.3-2.7.7-.6-2.7-2.7-.6.7-2.7L2.8 12l2.3-1.5-.7-2.7 2.7-.7.6-2.7 2.7.7z" />
    <circle cx="12" cy="12" r="3.2" />
  </Base>
);

export const IconoMatraz = (p: P) => (
  <Base {...p}>
    <path d="M9 3h6M10 3v6L4.5 18.5A1.7 1.7 0 006 21h12a1.7 1.7 0 001.5-2.5L14 9V3" />
    <circle cx="10" cy="16" r="1" /><circle cx="14" cy="14" r="1" /><path d="M10 16l4-2" />
  </Base>
);

export const IconoEdificio = (p: P) => (
  <Base {...p}>
    <path d="M4 21V5l8-2v18M12 8h8v13M2 21h20M7 8h2M7 12h2M7 16h2M15 12h2M15 16h2" />
  </Base>
);

export const IconoBirrete = (p: P) => (
  <Base {...p}>
    <path d="M2 9l10-5 10 5-10 5zM6 11v5c3 2.5 9 2.5 12 0v-5M22 9v6" />
  </Base>
);

export const IconoOrbita = (p: P) => (
  <Base {...p}>
    <circle cx="12" cy="12" r="8.5" /><ellipse cx="12" cy="12" rx="3.8" ry="8.5" /><path d="M3.5 12h17" />
  </Base>
);

export const IconoPersona = (p: P) => (
  <Base {...p}>
    <circle cx="10" cy="8" r="3.5" />
    <path d="M3.5 20c.8-3.6 3.4-5.5 6.5-5.5 1.6 0 3 .5 4.1 1.3M17 15.2V20h3" />
    <circle cx="17" cy="14" r="1.2" fill="currentColor" />
  </Base>
);

export const IconoX = (p: P) => (
  <Base strokeWidth={2.4} {...p}><path d="M6 6l12 12M18 6L6 18" /></Base>
);

export const IconoCheck = (p: P) => (
  <Base strokeWidth={2.4} {...p}><path d="M5 12.5l4.5 4.5L19 7.5" /></Base>
);

export const IconoGuardar = (p: P) => (
  <Base strokeWidth={2} {...p}><path d="M6 3h12v18l-6-4.5L6 21z" /></Base>
);

export const IconoDeshacer = (p: P) => (
  <Base strokeWidth={2} {...p}><path d="M9 14L4 9l5-5" /><path d="M4 9h10a6 6 0 010 12h-3" /></Base>
);

export const IconoCandado = (p: P) => (
  <Base {...p}><rect x="5" y="10.5" width="14" height="10" rx="2" /><path d="M8 10.5V7.5a4 4 0 018 0v3" /></Base>
);

export const IconoBrujula = (p: P) => (
  <Base {...p}><circle cx="12" cy="12" r="9" /><path d="M15.5 8.5l-2 5-5 2 2-5z" /></Base>
);

export const IconoLista = (p: P) => (
  <Base {...p}>
    <path d="M9 6h11M9 12h11M9 18h11" />
    <rect x="3" y="4.5" width="3" height="3" rx=".5" /><rect x="3" y="10.5" width="3" height="3" rx=".5" /><rect x="3" y="16.5" width="3" height="3" rx=".5" />
  </Base>
);

export const IconoMas = (p: P) => (
  <Base strokeWidth={2.4} {...p}><path d="M12 5v14M5 12h14" /></Base>
);

export const IconoBuscar = (p: P) => (
  <Base {...p}><circle cx="11" cy="11" r="6.5" /><path d="M16 16l4.5 4.5" /></Base>
);

export const IconoFlecha = (p: P) => (
  <Base {...p}><path d="M5 12h14M13 6l6 6-6 6" /></Base>
);

export const IconoAtras = (p: P) => (
  <Base {...p}><path d="M19 12H5M11 6l-6 6 6 6" /></Base>
);

export const IconoEscudo = (p: P) => (
  <Base {...p}><path d="M12 3l7.5 3v5.5c0 4.5-3.2 8.2-7.5 9.5-4.3-1.3-7.5-5-7.5-9.5V6z" /><path d="M8.8 12.2l2.2 2.2 4.2-4.4" /></Base>
);

export const IconoTablero = (p: P) => (
  <Base {...p}><rect x="3.5" y="3.5" width="7" height="9" rx="1.5" /><rect x="13.5" y="3.5" width="7" height="5" rx="1.5" /><rect x="13.5" y="11.5" width="7" height="9" rx="1.5" /><rect x="3.5" y="15.5" width="7" height="5" rx="1.5" /></Base>
);

export const IconoBuzon = (p: P) => (
  <Base {...p}><path d="M3.5 13.5l2.5-8h12l2.5 8v5a1.5 1.5 0 01-1.5 1.5H5a1.5 1.5 0 01-1.5-1.5z" /><path d="M3.5 13.5h5l1.5 2.5h4l1.5-2.5h5" /></Base>
);

export const IconoHistorial = (p: P) => (
  <Base {...p}><path d="M4 12a8 8 0 102.3-5.6" /><path d="M4 4v3.5h3.5" /><path d="M12 8v4.5l3 1.8" /></Base>
);

export const IconoSalir = (p: P) => (
  <Base {...p}><path d="M15 4h3a2 2 0 012 2v12a2 2 0 01-2 2h-3M10 8l-4 4 4 4M6 12h10" /></Base>
);

/** Trazo de circuito decorativo para la banda de las tarjetas. */
export function TrazoCircuito({ tam = 160, className }: { tam?: number; className?: string }) {
  return (
    <svg width={tam} height={tam} viewBox="0 0 120 120" fill="none" stroke="currentColor" strokeWidth="3" aria-hidden="true" className={className}>
      <path d="M0 30h40l15 15h65M0 70h25l15-15h20M60 120V80l15-15h45M90 0v30l-10 10" />
      <circle cx="40" cy="30" r="5" /><circle cx="60" cy="55" r="5" /><circle cx="75" cy="65" r="5" /><circle cx="80" cy="40" r="5" />
    </svg>
  );
}

/** Circuito roto, para estados de error. */
export const IconoCircuitoRoto = (p: P) => (
  <Base {...p}>
    <path d="M2 12h6l2-3M14 15l2-3h6M12 3v5M12 16v5" /><circle cx="10" cy="9" r="1.3" /><circle cx="14" cy="15" r="1.3" />
  </Base>
);
