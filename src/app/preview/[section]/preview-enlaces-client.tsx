"use client";

import { useEffect } from "react";
import { enlaceEnLaPrevia } from "./preview-enlaces";

/**
 * Dentro de la vista previa, un enlace de la web se queda en la vista previa
 * de la misma agencia (`enlaceEnLaPrevia`), y uno de fuera se abre en otra
 * pestaña. Escucha en captura, antes que el `Link` de Next.
 */
export function PreviewEnlaces() {
  useEffect(() => {
    const alPulsar = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0) return;
      if (!(e.target instanceof Element)) return;
      const a = e.target.closest("a[href]");
      if (!(a instanceof HTMLAnchorElement)) return;
      const href = a.getAttribute("href") ?? "";
      if (href.startsWith("#") || /^(mailto|tel):/i.test(href)) return;
      e.preventDefault();
      e.stopPropagation();
      const destino = enlaceEnLaPrevia(href, window.location);
      if (destino) window.location.href = destino;
      else window.open(a.href, "_blank", "noopener");
    };
    document.addEventListener("click", alPulsar, true);
    return () => document.removeEventListener("click", alPulsar, true);
  }, []);
  return null;
}
