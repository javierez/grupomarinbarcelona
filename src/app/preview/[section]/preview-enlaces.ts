/**
 * Adónde lleva, dentro de la vista previa del editor, un enlace de la web.
 *
 * La vista previa vive en el despliegue de otra agencia (la cuenta por
 * defecto). Un enlace a «/» o a «/nosotros» sin más abría esa otra web: Gemma
 * (Vidal) pulsó el logo y le salieron los pisos de León, Bilbao y Benavente de
 * Acrópolis (30-nov-2026). Cada página que la vista previa pinta va a su
 * `/preview/<sección>` con la cuenta; el resto, al aviso de que no se ve aquí.
 *
 * Puro.
 */
const SECCIONES: Record<string, string> = {
  "/": "home",
  "/nosotros": "nosotros",
  "/contacto": "contacto",
  "/servicios": "servicios",
  "/faqs": "faqs",
  "/blog": "blog",
  "/links": "links",
};

/** La sección de `/preview/<sección>` para una ruta de la web. */
export function seccionDeLaPrevia(ruta: string): string {
  const limpia = ruta.length > 1 ? ruta.replace(/\/+$/, "") : ruta;
  return SECCIONES[limpia] ?? "fuera";
}

/**
 * La URL de la vista previa para un enlace, con la cuenta y la firma de la
 * actual (`accountId`, `token`, `exp`), o null si el enlace no es de la web.
 */
export function enlaceEnLaPrevia(
  href: string,
  actual: { origin: string; search: string },
): string | null {
  let url: URL;
  try {
    url = new URL(href, actual.origin);
  } catch {
    return null;
  }
  if (url.origin !== actual.origin) return null;
  if (url.pathname.startsWith("/preview/")) return null;
  const firma = new URLSearchParams(actual.search);
  firma.delete("at");
  return `/preview/${seccionDeLaPrevia(url.pathname)}?${firma.toString()}${url.hash}`;
}
